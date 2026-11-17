/**
 * 境界体系（累计门槛模式）
 * 默认值来自设计稿：修为为「累计」门槛，不是每级所需。
 */

export interface RealmStage {
  name: string
  /** 累计门槛 */
  threshold: number
}

/** 正向境界：累计修为门槛 */
export const DEFAULT_REALMS: RealmStage[] = [
  { name: '凡人', threshold: 0 },
  { name: '炼气一层', threshold: 30 },
  { name: '炼气二层', threshold: 80 },
  { name: '炼气三层（气满）', threshold: 150 },
  { name: '筑基', threshold: 350 },
  { name: '结丹', threshold: 800 },
  { name: '元婴', threshold: 1800 },
  { name: '化神', threshold: 4000 },
  { name: '炼虚及以上', threshold: 8000 }
]

/** 魔修境界：魔气值（坏习惯扣分累计）阈值 */
export const DEFAULT_DEMONS: RealmStage[] = [
  { name: '入魔', threshold: 10 },
  { name: '练欲', threshold: 25 },
  { name: '化魔', threshold: 50 },
  { name: '魔丹', threshold: 100 },
  { name: '魔婴', threshold: 200 }
]

export interface RealmProgress {
  index: number
  /** 当前称号 */
  name: string
  /** 当前阶段门槛 */
  current: number
  /** 下一阶段门槛，null 表示已至顶层 */
  next: number | null
  nextName: string | null
  /** 距当前阶段已积累 */
  into: number
  /** 距下一阶段的跨度，null 表示已至顶层 */
  span: number | null
  /** 0-100 */
  percent: number
  isMax: boolean
}

/** 根据累计值定位所处阶段与进度 */
export function locate(stages: RealmStage[], value: number): RealmProgress {
  const list = stages.length ? stages : DEFAULT_REALMS
  const v = Math.max(0, value)

  let index = 0
  for (let i = 0; i < list.length; i++) {
    if (v >= list[i].threshold) index = i
    else break
  }

  const cur = list[index]
  const nxt = index + 1 < list.length ? list[index + 1] : null
  const into = v - cur.threshold
  const span = nxt ? Math.max(1, nxt.threshold - cur.threshold) : null
  const percent = span ? Math.min(100, (into / span) * 100) : 100

  return {
    index,
    name: cur.name,
    current: cur.threshold,
    next: nxt ? nxt.threshold : null,
    nextName: nxt ? nxt.name : null,
    into,
    span,
    percent,
    isMax: !nxt
  }
}

/** 魔气值对应的魔修境界，未达第一个阈值时返回 null */
export function demonOf(stages: RealmStage[], magic: number): RealmStage | null {
  let found: RealmStage | null = null
  for (const s of stages) {
    if (magic >= s.threshold) found = s
  }
  return found
}

/** 校验门槛：非负整数、严格递增 */
export function validateStages(
  stages: RealmStage[],
  firstMustBeZero: boolean
): string | null {
  if (!stages.length) return '境界不能为空'
  let prev = -1
  for (let i = 0; i < stages.length; i++) {
    const t = stages[i].threshold
    if (!Number.isFinite(t) || !Number.isInteger(t) || t < 0) {
      return `「${stages[i].name}」门槛需为非负整数`
    }
    if (firstMustBeZero && i === 0 && t !== 0) return '首个境界门槛必须为 0'
    if (t <= prev) return '门槛需严格递增'
    prev = t
  }
  return null
}
