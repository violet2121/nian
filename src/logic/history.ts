/** 修炼轨迹：记录首页每次 +1 / −1 的操作明细 */
import { nowText, toTimeText } from '@/utils/ui'
import type { GoalType } from '@/logic/goals'

export interface HistoryRecord {
  /** 唯一 id，导入导出保持不变 */
  id: string
  type: GoalType
  /** 目标 / 心魔名称（内功为系统名称） */
  name: string
  /** 本次操作后该项的累计次数 */
  count: number
  /** 本地时间文本，如 2026-11-16 22:30:30 */
  at: string
}

let seed = 0

function uid(): string {
  seed = (seed + 1) % 1296
  return (
    'h_' +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7) +
    seed.toString(36).padStart(2, '0')
  )
}

function toCount(raw: unknown): number {
  const v = Math.round(Number(raw))
  return Number.isFinite(v) && v > 0 ? v : 0
}

export function createRecord(input: {
  type: GoalType
  name: string
  count: number
  at?: string
}): HistoryRecord {
  return {
    id: uid(),
    type: input.type,
    name: input.name,
    count: toCount(input.count),
    at: input.at || nowText()
  }
}

/** 宽松清洗外部数据，非法项返回 null */
export function sanitizeRecord(raw: unknown): HistoryRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const type = o.type === 'habit' ? 'habit' : o.type === 'goal' ? 'goal' : null
  const name = typeof o.name === 'string' ? o.name.trim() : ''
  if (!type || !name) return null
  return {
    id: typeof o.id === 'string' && o.id ? o.id : uid(),
    type,
    name,
    count: toCount(o.count),
    at: toTimeText(o.at)
  }
}

export interface HistoryExportPayload {
  app: 'nian'
  kind: 'history'
  version: number
  exportedAt: string
  records: HistoryRecord[]
}

export function buildHistoryExport(records: HistoryRecord[]): string {
  const payload: HistoryExportPayload = {
    app: 'nian',
    kind: 'history',
    version: 1,
    exportedAt: new Date().toISOString(),
    records
  }
  return JSON.stringify(payload, null, 2)
}

/** 导入文本上限：满 10000 条的导出约 1.6M 字符，留足余量 */
export const IMPORT_MAX_CHARS = 5_000_000

/** 解析导入内容，支持 {records:[...]} 或裸数组 */
export function parseHistoryImport(text: string): { records: HistoryRecord[]; error?: string } {
  if (text.length > IMPORT_MAX_CHARS) return { records: [], error: '文件过大，无法导入' }
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (e) {
    return { records: [], error: 'JSON 格式有误' }
  }

  const rawList = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { records?: unknown }).records)
      ? (data as { records: unknown[] }).records
      : null

  if (!rawList) return { records: [], error: '未找到 records 列表' }

  const records: HistoryRecord[] = []
  for (const raw of rawList) {
    const record = sanitizeRecord(raw)
    if (record) records.push(record)
  }
  if (!records.length) return { records: [], error: '没有可导入的有效记录' }
  return { records }
}
