/**
 * 全量用户数据备份：直接读写各 store 的本地缓存。
 * 导入后由各 store 的 restore 再走一遍清洗，兼容旧版本数据结构。
 * 修炼轨迹现为分片存储，备份时合并成旧版单 key 数组，导入时再迁移回分片。
 */
import { HISTORY_META_KEY, LEGACY_HISTORY_KEY, historyChunkKey, useHistoryStore } from '@/stores/history'

const BACKUP_KEYS = [
  'nian-goals',
  'nian-settings',
  'nian-cultivation',
  'nian-history',
  'nian-quotes',
  'nian-theme'
] as const

export type BackupKey = (typeof BACKUP_KEYS)[number]

export type BackupData = Partial<Record<BackupKey, unknown>>

interface BackupPayload {
  app: 'nian'
  kind: 'backup'
  version: number
  exportedAt: string
  data: BackupData
}

/** 导出文件名：nian-用户数据-20261118-2249.json */
export function backupFileName(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `nian-用户数据-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}

/** 修炼记录单独导出的文件名：nian-修炼记录-20261101-20261123.json */
export function historyBackupFileName(records: { at: string }[]): string {
  if (!records.length) return 'nian-修炼记录.json'
  const compact = (s: string) => s.replace(/[-: ]/g, '')
  const sorted = [...records].sort((a, b) => a.at.localeCompare(b.at))
  return `nian-修炼记录-${compact(sorted[0].at)}-${compact(sorted[sorted.length - 1].at)}.json`
}

/** 把分片存储合并成备份用的单数组 */
function readChunkedHistory(): unknown[] {
  const total = Number(uni.getStorageSync(HISTORY_META_KEY)) || 0
  const all: unknown[] = []
  for (let i = 0; i < total; i++) {
    const part = uni.getStorageSync(historyChunkKey(i))
    if (Array.isArray(part)) all.push(...part)
  }
  return all
}

export function buildBackup(): string {
  const data: BackupData = {}
  for (const key of BACKUP_KEYS) {
    try {
      if (key === LEGACY_HISTORY_KEY) {
        // 记录是 300ms 防抖落盘，优先取内存真值，避免漏掉刚打的卡；
        // store 还没恢复（内存为空）时再回退到分片存储。
        let inMemory: unknown[] = []
        try {
          inMemory = useHistoryStore().records.slice()
        } catch (e) {
          /* 无 active pinia 时忽略 */
        }
        const chunked = inMemory.length ? inMemory : readChunkedHistory()
        const legacy = uni.getStorageSync(key)
        const value = chunked.length ? chunked : Array.isArray(legacy) ? legacy : ''
        if (Array.isArray(value)) data[key] = value
        continue
      }
      const value = uni.getStorageSync(key)
      if (value !== '' && value !== null && value !== undefined) data[key] = value
    } catch (e) {
      /* ignore */
    }
  }
  const payload: BackupPayload = {
    app: 'nian',
    kind: 'backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  }
  return JSON.stringify(payload, null, 2)
}

export function parseBackup(text: string): { data?: BackupData; error?: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (e) {
    return { error: 'JSON 格式有误' }
  }
  if (!raw || typeof raw !== 'object') return { error: '备份内容格式有误' }

  const obj = raw as Record<string, unknown>
  if (obj.kind !== 'backup' || !obj.data || typeof obj.data !== 'object') {
    return { error: '不是有效的用户数据备份' }
  }

  const src = obj.data as Record<string, unknown>
  const data: BackupData = {}
  let hit = 0
  for (const key of BACKUP_KEYS) {
    if (src[key] !== null && src[key] !== undefined) {
      data[key] = src[key]
      hit += 1
    }
  }
  if (!hit) return { error: '备份中没有可导入的数据' }
  return { data }
}

/** 备份里的修炼记录走旧版单 key，先清掉现有分片，交给 history.restore 迁移 */
function clearHistoryStorage() {
  try {
    const total = Number(uni.getStorageSync(HISTORY_META_KEY)) || 0
    for (let i = 0; i < total; i++) uni.removeStorageSync(historyChunkKey(i))
    uni.removeStorageSync(HISTORY_META_KEY)
    uni.removeStorageSync(LEGACY_HISTORY_KEY)
  } catch (e) {
    /* ignore */
  }
}

/** 写入缓存，调用方随后需触发各 store 的 restore 重新载入 */
export function applyBackup(data: BackupData) {
  // 旧备份没有修炼记录时不要动本地记录，避免「导入后记录被清空」
  if (LEGACY_HISTORY_KEY in data) clearHistoryStorage()
  for (const key of BACKUP_KEYS) {
    if (!(key in data)) continue
    try {
      uni.setStorageSync(key, data[key])
    } catch (e) {
      /* ignore */
    }
  }
}

/* ---------------- 云端备份的本地元信息 ---------------- */

/** 只缓存「上次备份时间/大小」，避免每次进设置页都请求云端 */
const META_KEY = 'nian-backup-meta'

export interface BackupMetaCache {
  /** 上次成功备份的时间戳 */
  at: number
  /** 备份字节数 */
  size: number
}

export function readBackupMeta(): BackupMetaCache | null {
  try {
    const v = uni.getStorageSync(META_KEY) as BackupMetaCache | ''
    if (!v || typeof v !== 'object') return null
    const at = Number(v.at)
    if (!at) return null
    return { at, size: Number(v.size) || 0 }
  } catch (e) {
    return null
  }
}

export function writeBackupMeta(meta: BackupMetaCache) {
  try {
    uni.setStorageSync(META_KEY, meta)
  } catch (e) {
    /* ignore */
  }
}

/** 文本的字节数（UTF-8 近似），用于 10MB 上限判断 */
export function byteLength(text: string): number {
  try {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length
  } catch (e) {
    /* ignore */
  }
  return text.length * 2
}

/** 演示账号单次备份允许上传的目标/习惯条数上限 */
export const DEMO_BACKUP_LIMIT = 50

/**
 * 演示账号备份裁剪：只保留前 N 条目标/习惯与前 N 条修炼轨迹。
 * 返回裁剪后的备份字符串与原始条数，便于提示「共 X 条，已截取前 N 条」。
 */
export function limitDemoBackup(
  text: string,
  limit = DEMO_BACKUP_LIMIT
): { text: string; total: number; kept: number } {
  try {
    const raw = JSON.parse(text) as { data?: Record<string, any> }
    const data = raw && raw.data
    if (!data) return { text, total: 0, kept: 0 }

    let total = 0
    let kept = 0
    let changed = false

    // 目标 / 习惯：可能是数组，也可能是 { items, inner } 结构
    const goals = data['nian-goals']
    const goalsItems: any[] | null = Array.isArray(goals)
      ? goals
      : goals && Array.isArray(goals.items)
        ? goals.items
        : null
    if (goalsItems) {
      total += goalsItems.length
      if (goalsItems.length > limit) {
        const sliced = goalsItems.slice(0, limit)
        data['nian-goals'] = Array.isArray(goals) ? sliced : { ...goals, items: sliced }
        kept += limit
        changed = true
      } else {
        kept += goalsItems.length
      }
    }

    // 修炼轨迹：直接存数组
    const history = data['nian-history']
    if (Array.isArray(history)) {
      total += history.length
      if (history.length > limit) {
        data['nian-history'] = history.slice(0, limit)
        kept += limit
        changed = true
      } else {
        kept += history.length
      }
    }

    if (!changed) return { text, total, kept }
    return { text: JSON.stringify(raw, null, 2), total, kept }
  } catch (e) {
    return { text, total: 0, kept: 0 }
  }
}

