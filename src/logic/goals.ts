/** 目标 / 心魔 数据模型与模板 */
import { nowText, toTimeText } from '@/utils/ui'

export type GoalType = 'goal' | 'habit'

export interface GoalItem {
  /** 唯一 id，导入导出保持不变 */
  id: string
  type: GoalType
  name: string
  /** 咒语：一句话鼓励 */
  mantra: string
  note: string
  /** 新建时间：用户本地时间文本，如 2026-11-16 22:30:30 */
  createdAt: string
  /** 累计分数：该项被点按的次数 */
  score: number
}

export const LIMITS = {
  name: 10,
  mantra: 20,
  note: 150
}

export interface GoalTemplate {
  type: GoalType
  name: string
  mantra: string
}

/** 快速选择模板（按 type 分组展示） */
export const GOAL_TEMPLATES: GoalTemplate[] = [
  { type: 'habit', name: '熬夜', mantra: '早睡，是最好的修行' },
  { type: 'habit', name: '甜食', mantra: '戒一口甜，留一分清明' },
  { type: 'habit', name: '赖床', mantra: '醒来即起，莫负晨光' },
  { type: 'habit', name: '打游戏', mantra: '一局之后，便是山海' },
  { type: 'habit', name: '刷视频', mantra: '放下手机，回到此刻' },
  { type: 'habit', name: '拖延', mantra: '此刻就做，不待明日' },
  { type: 'goal', name: '读书', mantra: '每日一页，亦是修行' },
  { type: 'goal', name: '健身', mantra: '一滴汗，一分道心' },
  { type: 'goal', name: '背单词', mantra: '词汇即符咒，日渐成篇' },
  { type: 'goal', name: '喝水', mantra: '水润无声，气自充盈' },
  { type: 'goal', name: '早起', mantra: '一日之计，始于黎明' },
  { type: 'goal', name: '冥想', mantra: '静坐一刻，万念归心' },
  { type: 'goal', name: '看风景', mantra: '只看一分钟，也算出游' },
  { type: 'goal', name: '听歌', mantra: '一首歌的时间，心魔就散了' }
]

export function templatesOf(type: GoalType): GoalTemplate[] {
  return GOAL_TEMPLATES.filter((t) => t.type === type)
}

/* ---------------- 系统默认目标：内功 ---------------- */
/** 内功不展示为首页小按钮：点击目标圆圈空白处即 +1 */
export const INNER_ID = 'sys-inner'
export const INNER_NAME = '内功'
export const INNER_MANTRA = '每次克制心魔都是胜利！哪怕什么都不做'

export function createInnerGoal(): GoalItem {
  return {
    id: INNER_ID,
    type: 'goal',
    name: INNER_NAME,
    mantra: INNER_MANTRA,
    note: '',
    createdAt: nowText(),
    score: 0
  }
}

/* ---------------- 系统默认心魔：心魔 ---------------- */
/** 与「内功」对称：不展示为首页小按钮，点击心魔圆圈空白处即 −1 */
export const INNER_DEMON_ID = 'sys-demon'
export const INNER_DEMON_NAME = '心魔'
export const INNER_DEMON_MANTRA = '一念执着，便落魔障'

export function createInnerDemon(): GoalItem {
  return {
    id: INNER_DEMON_ID,
    type: 'habit',
    name: INNER_DEMON_NAME,
    mantra: INNER_DEMON_MANTRA,
    note: '',
    createdAt: nowText(),
    score: 0
  }
}

let seed = 0

/** 唯一 id：时间戳 + 随机段 + 自增段 */
export function uid(): string {
  seed = (seed + 1) % 1296
  return (
    'g_' +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7) +
    seed.toString(36).padStart(2, '0')
  )
}

export function clampText(text: string, max: number): string {
  return (text || '').slice(0, max)
}

export function createGoal(input: {
  type: GoalType
  name: string
  mantra?: string
  note?: string
}): GoalItem {
  return {
    id: uid(),
    type: input.type,
    name: clampText(input.name.trim(), LIMITS.name),
    mantra: clampText((input.mantra || '').trim(), LIMITS.mantra),
    note: clampText((input.note || '').trim(), LIMITS.note),
    createdAt: nowText(),
    score: 0
  }
}

/** 宽松清洗外部数据，非法项返回 null */
export function sanitizeGoal(raw: unknown): GoalItem | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const type = o.type === 'habit' ? 'habit' : o.type === 'goal' ? 'goal' : null
  const name = typeof o.name === 'string' ? o.name.trim() : ''
  if (!type || !name) return null
  return {
    id: typeof o.id === 'string' && o.id ? o.id : uid(),
    type,
    name: clampText(name, LIMITS.name),
    mantra: clampText(typeof o.mantra === 'string' ? o.mantra : '', LIMITS.mantra),
    note: clampText(typeof o.note === 'string' ? o.note : '', LIMITS.note),
    createdAt: toTimeText(o.createdAt),
    score: toScore(o.score)
  }
}

/** 分数：非负整数，缺失或非法时为 0 */
export function toScore(raw: unknown): number {
  const v = Math.round(Number(raw))
  return Number.isFinite(v) && v > 0 ? v : 0
}

export interface ExportPayload {
  app: 'nian'
  version: number
  exportedAt: string
  items: GoalItem[]
}

export function buildExport(items: GoalItem[]): string {
  const payload: ExportPayload = {
    app: 'nian',
    version: 1,
    exportedAt: new Date().toISOString(),
    items
  }
  return JSON.stringify(payload, null, 2)
}

/** 解析导入内容，支持 {items:[...]} 或裸数组 */
export function parseImport(text: string): { items: GoalItem[]; error?: string } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (e) {
    return { items: [], error: 'JSON 格式有误' }
  }

  const rawList = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? ((data as { items: unknown[] }).items)
      : null

  if (!rawList) return { items: [], error: '未找到 items 列表' }

  const items: GoalItem[] = []
  for (const raw of rawList) {
    const item = sanitizeGoal(raw)
    if (item) items.push(item)
  }
  if (!items.length) return { items: [], error: '没有可导入的有效数据' }
  return { items }
}
