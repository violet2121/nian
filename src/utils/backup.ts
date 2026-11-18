/**
 * 全量用户数据备份：直接读写各 store 的本地缓存。
 * 导入后由各 store 的 restore 再走一遍清洗，兼容旧版本数据结构。
 */
const BACKUP_KEYS = [
  'nian-goals',
  'nian-settings',
  'nian-cultivation',
  'nian-history',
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

/** 导出文件名：nian-backup-20261118-2249.json */
export function backupFileName(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `nian-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}

export function buildBackup(): string {
  const data: BackupData = {}
  for (const key of BACKUP_KEYS) {
    try {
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

/** 写入缓存，调用方随后需触发各 store 的 restore 重新载入 */
export function applyBackup(data: BackupData) {
  for (const key of BACKUP_KEYS) {
    if (!(key in data)) continue
    try {
      uni.setStorageSync(key, data[key])
    } catch (e) {
      /* ignore */
    }
  }
}
