/**
 * 修行录：本周（周一至周日）的修行分析。
 * 纯函数，图表数据与文案都在这里算好，组件只负责展示。
 */
import type { HistoryRecord } from '@/logic/history'
import { DEMO_GOAL_NAMES, DEMO_HABIT_NAMES } from '@/logic/demo'

export type DayStatus = 'active' | 'void' | 'mist'

export interface WeekDay {
  /** YYYY-MM-DD */
  date: string
  /** 周一 ~ 周日 */
  label: string
  /** 几号 */
  dayNum: number
  goal: number
  demon: number
  /** active=有记录，void=断签，mist=道途未启/未来 */
  status: DayStatus
}

export interface CausalEvent {
  kind: 'good' | 'bad'
  title: string
  desc: string
}

export interface HourStat {
  hour: number
  goal: number
  demon: number
}

export interface WeeklyReport {
  weekNo: number
  rangeText: string
  days: WeekDay[]
  activeDays: number
  total: number
  goalTotal: number
  demonTotal: number
  title: string
  subtitle: string
  /** 阳性占比（修为 vs 魔气），0~100 */
  yangPercent: number
  /** 24 小时分布 */
  hourly: HourStat[]
  /** 道途起点（首条记录日期），空串表示还没有任何记录 */
  startDate: string
  hasData: boolean
  hasMist: boolean
  /** 高效时段 */
  peakPeriod: string
  /** 基于行为心理学的本周建议 */
  insight: string
  /** 心魔最集中的时段（无样本时为空串） */
  demonSlot: string
  demonSlotCount: number
  events: CausalEvent[]
}

const WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const PERIODS = ['清晨', '白天', '夜晚', '深夜']

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function dateText(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** 本周一（周日算上一周的周一） */
export function startOfWeek(base: Date): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  const day = d.getDay()
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day))
  return d
}

/** 本周日（演示模式把整周展示完整时使用） */
export function endOfWeek(base: Date): Date {
  const monday = startOfWeek(base)
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
}

/** ISO 周号 */
function isoWeekNo(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

function periodOf(at: string): string {
  const hour = Number(at.slice(11, 13))
  if (hour >= 5 && hour < 9) return '清晨'
  if (hour >= 9 && hour < 17) return '白天'
  if (hour >= 17 && hour < 22) return '夜晚'
  return '深夜'
}

function tierOf(activeDays: number): { title: string; subtitle: string } {
  if (activeDays <= 0) return { title: '道途未启', subtitle: '先启动，再谈坚持' }
  if (activeDays === 1) return { title: '初识道途', subtitle: '小到不会失败，才是好开始' }
  if (activeDays <= 3) return { title: '三日筑基', subtitle: '大脑开始把动作和场景绑定' }
  if (activeDays <= 6) return { title: '五日淬体', subtitle: '新鲜感退潮，靠缩小动作守住连续性' }
  return { title: '七日周天', subtitle: '行为开始自动化，庆祝比加量更重要' }
}

/**
 * 时段建议阈值（启发式，不是某篇论文的直接结论）：
 * - 少于 3 次时占比波动过大，不做时段判断；
 * - 一天分四个时段，随机分布时单时段约 25%，≥60% 才算明显集中。
 */
const SLOT_MIN_COUNT = 3
const SLOT_DOMINANT_SHARE = 0.6

/** 基于时间规律与行为心理学的每周建议 */
function buildInsight(
  activeDays: number,
  goalTotal: number,
  demonTotal: number,
  demonCount: number,
  voidCount: number,
  demonSlot: string,
  demonSlotCount: number,
  peakPeriod: string
): string {
  if (!activeDays) {
    return '先不谈坚持：今天只做 1 次「小到不会失败」的动作，2 分钟就够。启动了，才有后面的故事。'
  }

  // 首步分析：阻力明显大于行动时，先缩小战场，而不是加码
  if (demonTotal > 3 && demonTotal > goalTotal) {
    if (demonCount > 1) {
      return `本周心魔 ${demonTotal} 次，多于修为 ${goalTotal} 次。你同时在追 ${demonCount} 个心魔，一起对抗很难赢——一个阶段只专注一个，先挑最容易察觉的那个。`
    }
    return `本周心魔 ${demonTotal} 次，多于修为 ${goalTotal} 次。先把目标改轻：看 1 分钟风景、听一首歌都算完成，让「做到」比「对抗」更容易。`
  }

  const share = demonTotal ? demonSlotCount / demonTotal : 0
  if (demonTotal >= SLOT_MIN_COUNT && share >= SLOT_DOMINANT_SHARE) {
    if (demonSlot === '深夜') {
      return `本周 ${demonTotal} 次心魔里有 ${demonSlotCount} 次发生在深夜（22 点后）。深夜是自控力和判断力最薄的时候，睡眠不足还会继续拖累第二天——别在这个时段做决定，也别给自己加任务；睡前 1 小时只做放松，尽量早睡。想练的话，把最小动作放到${peakPeriod}。`
    }
    if (demonSlot === '清晨') {
      return `本周 ${demonTotal} 次心魔里有 ${demonSlotCount} 次发生在清晨。醒来后先按固定流程做一个小动作（喝水、洗漱、拉伸），不要一起床就做艰难决定，也别把任务全堆到早上。如果经常如此，优先检查昨晚是否睡够。`
    }
    if (demonSlot === '夜晚') {
      return `本周 ${demonTotal} 次心魔里有 ${demonSlotCount} 次发生在傍晚到睡前。一天的自控力用到这时已经所剩不多，这是正常的决策疲劳：这段时间只保留最小动作，不加新任务，需要判断的事挪到上午。`
    }
    return `本周 ${demonTotal} 次心魔里有 ${demonSlotCount} 次发生在白天，可能与工作或学习压力有关。提前给自己准备一个 2 分钟替代动作，压力上来时先做它，而不是硬扛。`
  }

  if (activeDays === 1) {
    return '第一天就够了。微习惯的关键是「小到不会失败」：明天在同一个时间、同一个场景再做一次，让环境替你记住它。'
  }
  if (voidCount >= 2) {
    return '本周有两次以上断签。别把它当成意志力问题——把动作缩小一半，并固定在同一个时间点，先恢复频率，再谈强度。'
  }
  if (activeDays === 7) {
    return `本周七天都有行动。现在最该做的是保持而不是加量；你的高效时段是${peakPeriod}，把它当作固定触发点，其余时间不必给自己加任务。`
  }
  if (activeDays <= 3) {
    return `本周 ${activeDays} 天有行动，已经起步。把动作绑在${peakPeriod}的固定场景里，让环境提醒你，而不是靠意志力。`
  }
  return `本周 ${activeDays} 天有行动，连续性正在建立。一周中最容易松懈的是中后段（周四至周六），这不是你不够自律，而是新鲜感退潮——把动作缩小一半，先别断链。`
}

function buildEvents(days: WeekDay[], report: Omit<WeeklyReport, 'events'>): CausalEvent[] {
  const events: CausalEvent[] = []
  if (!report.hasData) return events

  // 最长连续
  let best = 0
  let cur = 0
  for (const d of days) {
    if (d.status === 'active') {
      cur += 1
      if (cur > best) best = cur
    } else {
      cur = 0
    }
  }
  if (best >= 2) {
    events.push({
      kind: 'good',
      title: `连续 ${best} 天 · 链条未断`,
      desc: '连续性比单次强度更能预测习惯养成，明天维持最小动作即可'
    })
  } else {
    events.push({
      kind: 'good',
      title: `本周有 ${report.activeDays} 天行动`,
      desc: '断点不是失败，用「绝不断两次」接回：明天只做最小版本'
    })
  }

  // 最佳单日
  const bestDay = days
    .filter((d) => d.status === 'active')
    .reduce<WeekDay | null>((m, d) => (!m || d.goal > m.goal ? d : m), null)
  if (bestDay && bestDay.goal > 0) {
    events.push({
      kind: 'good',
      title: `${bestDay.label}修行 ${bestDay.goal} 次`,
      desc: `小赢会提升自我效能感；记住当时的时间与场景，明天复用同一个触发点（${report.peakPeriod}最勤）`
    })
  }

  // 断签
  const voids = days.filter((d) => d.status === 'void')
  if (voids.length) {
    events.push({
      kind: 'bad',
      title: `${voids.map((d) => d.label).join('、')}断签`,
      desc: '一次中断不等于失败；规则是「绝不断两次」，明天做最小版本就能接回'
    })
  }

  // 心魔最多的一天
  const demonDay = days.reduce<WeekDay | null>((m, d) => (!m || d.demon > m.demon ? d : m), null)
  if (demonDay && demonDay.demon > 0) {
    events.push({
      kind: 'bad',
      title: `${demonDay.label}心魔出现 ${demonDay.demon} 次`,
      desc: `心魔多出现在${report.demonSlot || '疲劳或情绪低落时'}，提前准备一个 2 分钟替代动作`
    })
  }

  if (!events.some((e) => e.kind === 'bad')) {
    events.push({ kind: 'good', title: '本周零心魔', desc: '阻力低说明当前环境合适，把当时的时间地点记下来继续沿用' })
  }

  return events.slice(0, 4)
}

/** 生成本周修行录；today 可注入便于测试 */
export function buildWeeklyReport(
  records: HistoryRecord[],
  today = new Date(),
  /** 用户在目标管理里配置的心魔数量（含系统心魔） */
  demonCount = 1
): WeeklyReport {
  const monday = startOfWeek(today)
  const todayText = dateText(today)
  const startDate = records.length
    ? records.reduce((min, r) => (r.at.slice(0, 10) < min ? r.at.slice(0, 10) : min), '9999-12-31')
    : ''

  const days: WeekDay[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    days.push({
      date: dateText(d),
      label: WEEK_LABELS[i],
      dayNum: d.getDate(),
      goal: 0,
      demon: 0,
      status: 'void'
    })
  }

  const index = new Map(days.map((d) => [d.date, d]))
  for (const r of records) {
    const day = index.get(r.at.slice(0, 10))
    if (!day) continue
    if (r.type === 'goal') day.goal += 1
    else day.demon += 1
  }

  for (const d of days) {
    if (!records.length || d.date < startDate || d.date > todayText) {
      d.status = 'mist'
    } else {
      d.status = d.goal + d.demon > 0 ? 'active' : 'void'
    }
    // 迷雾日不参与统计（可能来自演示数据的未来日期）
    if (d.status === 'mist') {
      d.goal = 0
      d.demon = 0
    }
  }

  // 修炼天数只看正向记录：只有心魔的日子不应算作「有修炼」
  const activeDays = days.filter((d) => d.goal > 0).length
  const goalTotal = days.reduce((s, d) => s + d.goal, 0)
  const demonTotal = days.reduce((s, d) => s + d.demon, 0)
  const sum = goalTotal + demonTotal
  const yangPercent = sum ? Math.round((goalTotal / sum) * 100) : 50

  const periodMap = new Map<string, number>(PERIODS.map((p) => [p, 0]))
  for (const r of records) {
    if (r.at.slice(0, 10) < days[0].date || r.at.slice(0, 10) > days[6].date) continue
    const p = periodOf(r.at)
    periodMap.set(p, (periodMap.get(p) || 0) + 1)
  }
  const peakPeriod = PERIODS.reduce((best, p) => ((periodMap.get(p) || 0) > (periodMap.get(best) || 0) ? p : best), PERIODS[0])

  const hourly: HourStat[] = Array.from({ length: 24 }, (_, hour) => ({ hour, goal: 0, demon: 0 }))
  for (const r of records) {
    const day = r.at.slice(0, 10)
    if (day < days[0].date || day > days[6].date) continue
    const h = Number(r.at.slice(11, 13))
    if (h < 0 || h > 23) continue
    if (r.type === 'goal') hourly[h].goal += 1
    else hourly[h].demon += 1
  }

  const { title, subtitle } = tierOf(activeDays)
  const voidCount = days.filter((d) => d.status === 'void').length

  // 心魔时段分布
  const slotCount: Record<string, number> = { 清晨: 0, 白天: 0, 夜晚: 0, 深夜: 0 }
  for (const r of records) {
    const day = r.at.slice(0, 10)
    if (r.type !== 'habit' || day < days[0].date || day > days[6].date) continue
    const p = periodOf(r.at)
    slotCount[p] = (slotCount[p] || 0) + 1
  }
  const demonSlotCount = Math.max(0, ...Object.values(slotCount))
  const demonSlot = demonSlotCount
    ? Object.keys(slotCount).find((k) => slotCount[k] === demonSlotCount) || ''
    : ''

  const insight = buildInsight(
    activeDays,
    goalTotal,
    demonTotal,
    demonCount,
    voidCount,
    demonSlot,
    demonSlotCount,
    peakPeriod
  )
  const endMonth = Number(days[6].date.slice(5, 7))
  const rangeText = `${monday.getMonth() + 1}.${monday.getDate()} - ${endMonth}.${days[6].dayNum}`

  const base = {
    weekNo: isoWeekNo(today),
    rangeText,
    days,
    activeDays,
    total: goalTotal + demonTotal,
    goalTotal,
    demonTotal,
    title,
    subtitle,
    yangPercent,
    hourly,
    startDate,
    hasData: activeDays > 0,
    hasMist: days.some((d) => d.status === 'mist'),
    peakPeriod,
    insight,
    demonSlot,
    demonSlotCount
  }

  return { ...base, events: buildEvents(days, base) }
}

/** 演示场景：不同数据组合会触发不同的时段建议 */
export interface DemoScenario {
  id: string
  /** 切换按钮上的短名 */
  name: string
  /** 演示用的心魔配置数量（默认 3，用于触发首步分析） */
  demonCount?: number
  build: (today?: Date) => HistoryRecord[]
}

interface DemoBuilder {
  out: HistoryRecord[]
  dayGoals: (w: number, i: number, count: number, hours: number[]) => void
  demon: (w: number, i: number, hour: number) => void
}

function makeBuilder(today: Date): DemoBuilder {
  const baseMonday = startOfWeek(today)
  const names = DEMO_GOAL_NAMES
  const out: HistoryRecord[] = []
  let seed = 0
  const dateOf = (w: number, i: number) =>
    dateText(
      new Date(baseMonday.getFullYear(), baseMonday.getMonth(), baseMonday.getDate() - w * 7 + i)
    )

  return {
    out,
    dayGoals(w, i, count, hours) {
      const date = dateOf(w, i)
      for (let j = 0; j < count; j++) {
        seed += 1
        out.push({
          id: `demo_${date}_${j}`,
          type: 'goal',
          name: names[(seed + j) % names.length],
          count: j + 1,
          at: `${date} ${pad2(hours[(seed + j) % hours.length])}:${pad2((seed * 7) % 60)}:00`
        })
      }
    },
    demon(w, i, hour) {
      seed += 1
      const date = dateOf(w, i)
      out.push({
        id: `demo_${date}_d${seed}`,
        type: 'habit',
        name: DEMO_HABIT_NAMES[seed % DEMO_HABIT_NAMES.length],
        count: 1,
        at: `${date} ${pad2(hour)}:${pad2((seed * 11) % 60)}:00`
      })
    }
  }
}

/** 满勤 + 心魔集中在深夜 */
function demoNight(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  for (let w = 0; w < 3; w++) {
    for (let i = 0; i < 7; i++) {
      b.dayGoals(w, i, 1 + ((i + w) % 4), [6, 12, 19, 21])
      if ((i + w) % 2 === 1) b.demon(w, i, [23, 0, 1][(i + w) % 3])
    }
  }
  return b.out
}

/** 缺一天 + 心魔集中在清晨 */
function demoMorning(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  for (let w = 0; w < 3; w++) {
    for (const i of [0, 1, 2, 3, 4, 6]) {
      b.dayGoals(w, i, 1 + ((i + w) % 3), [6, 8, 12, 19])
      if ((i + w) % 2 === 0) b.demon(w, i, [6, 7, 8][i % 3])
    }
  }
  return b.out
}

/** 两次断签 + 少量心魔（触发「绝不断两次」建议） */
function demoVoids(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  for (let w = 0; w < 3; w++) {
    for (const i of [0, 1, 3, 5, 6]) {
      b.dayGoals(w, i, 1 + ((i + w) % 3), [9, 15, 20])
    }
    b.demon(w, 0, 21)
  }
  return b.out
}

/** 阻力明显大于行动：目标很少、心魔很多（配置了多个心魔） */
function demoOverwhelmed(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  for (let w = 0; w < 3; w++) {
    for (const i of [1, 3, 5]) b.dayGoals(w, i, 1, [10])
    for (const i of [0, 1, 2, 4, 6]) b.demon(w, i, [20, 21, 22][i % 3])
  }
  return b.out
}

/** 只追一个心魔但很重：建议把目标改轻 */
function demoSimplify(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  for (let w = 0; w < 3; w++) {
    for (const i of [2, 4]) b.dayGoals(w, i, 1, [21])
    for (const i of [0, 1, 3, 5]) b.demon(w, i, [15, 20][i % 2])
  }
  return b.out
}

/** 刚起步：只有第一天 */
function demoNewbie(today = new Date()): HistoryRecord[] {
  const b = makeBuilder(today)
  b.dayGoals(0, 0, 1, [8])
  return b.out
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  { id: 'night', name: '深夜心魔', build: demoNight },
  { id: 'overwhelmed', name: '心魔缠身', demonCount: 3, build: demoOverwhelmed },
  { id: 'simplify', name: '目标太重', demonCount: 1, build: demoSimplify },
  { id: 'morning', name: '清晨心魔', build: demoMorning },
  { id: 'voids', name: '断签两次', build: demoVoids },
  { id: 'newbie', name: '初识道途', build: demoNewbie },
  { id: 'none', name: '道途未启', build: () => [] }
]

export function buildDemoRecords(
  scenario: string | DemoScenario = 'night',
  today = new Date()
): HistoryRecord[] {
  const target =
    typeof scenario === 'string'
      ? DEMO_SCENARIOS.find((s) => s.id === scenario) || DEMO_SCENARIOS[0]
      : scenario
  return target.build(today)
}
