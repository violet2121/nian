/**
 * 修仙月报：把某个月的修炼轨迹汇总成可读的统计与 CSV 月报。
 * 纯函数，不依赖 store / 平台 API。
 */
import type { HistoryRecord } from '@/logic/history'

export interface RankItem {
  name: string
  count: number
  /** 相对最高值的百分比，用于画条 */
  percent: number
}

export interface PeriodItem {
  label: string
  count: number
  percent: number
}

export interface MonthlyReport {
  month: string
  daysInMonth: number
  total: number
  goalCount: number
  demonCount: number
  activeDays: number
  /** 最长连续修炼天数（当月内） */
  goalStreak: number
  /** 最长连续心魔天数（当月内） */
  demonStreak: number
  /** 小红花数量 = 连续修炼天数 */
  flowers: number
  kaomoji: string
  topGoals: RankItem[]
  periods: PeriodItem[]
  /** 记录最多的时段（清晨/白天/夜晚/深夜） */
  peakLabel: string
  message: string
  /** 当月记录，按时间正序 */
  records: HistoryRecord[]
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

function dayKey(at: string): string {
  return at.slice(0, 10)
}

function longestStreak(daySet: Set<string>, month: string): number {
  let best = 0
  let cur = 0
  const total = daysInMonth(month)
  for (let d = 1; d <= total; d++) {
    const key = `${month}-${pad2(d)}`
    if (daySet.has(key)) {
      cur += 1
      if (cur > best) best = cur
    } else {
      cur = 0
    }
  }
  return best
}

function periodOf(at: string): string {
  const hour = Number(at.slice(11, 13))
  if (hour >= 5 && hour < 9) return '清晨'
  if (hour >= 9 && hour < 17) return '白天'
  if (hour >= 17 && hour < 22) return '夜晚'
  return '深夜'
}

function pickKaomoji(streak: number): string {
  if (streak >= 6) return '(｡•́︿•̀｡)'
  if (streak >= 3) return '(╥﹏╥)'
  if (streak >= 1) return '(・_・;)'
  return ''
}

function buildMessage(r: Omit<MonthlyReport, 'message'>): string {
  if (r.total === 0) return '这个月没有留下修炼记录，下个月重新出发也不迟。'
  if (r.demonStreak >= 3) {
    return `心魔连续 ${r.demonStreak} 天出没 ${r.kaomoji}，记得照顾好自己，明天再战。`
  }
  if (r.goalStreak >= 5) {
    return `连续 ${r.goalStreak} 天不曾间断，这一排红梅都归你 ✿`
  }
  return `本月修炼 ${r.total} 次，${r.peakLabel}是你的高频时段，`+`${r.peakLabel==='深夜'?'注意早点休息哦':'继续保持'}。`
}

function withPercent<T extends { count: number }>(items: T[]): (T & { percent: number })[] {
  const max = items.reduce((m, i) => Math.max(m, i.count), 0) || 1
  return items.map((i) => ({ ...i, percent: Math.round((i.count / max) * 100) }))
}

/** 生成指定月份的月报；month 形如 2026-11 */
export function buildMonthlyReport(records: HistoryRecord[], month: string): MonthlyReport {
  const inMonth = records
    .filter((r) => r.at.slice(0, 7) === month)
    .sort((a, b) => a.at.localeCompare(b.at))

  const goals = inMonth.filter((r) => r.type === 'goal')
  const demons = inMonth.filter((r) => r.type !== 'goal')

  const goalDays = new Set(goals.map((r) => dayKey(r.at)))
  const demonDays = new Set(demons.map((r) => dayKey(r.at)))
  const allDays = new Set(inMonth.map((r) => dayKey(r.at)))

  const nameMap = new Map<string, number>()
  for (const r of goals) nameMap.set(r.name, (nameMap.get(r.name) || 0) + 1)
  const topGoals = withPercent(
    [...nameMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
  )

  const periodOrder = ['清晨', '白天', '夜晚', '深夜']
  const periodMap = new Map<string, number>(periodOrder.map((p) => [p, 0]))
  for (const r of inMonth) {
    const p = periodOf(r.at)
    periodMap.set(p, (periodMap.get(p) || 0) + 1)
  }
  const periods = withPercent(
    periodOrder.map((label) => ({ label, count: periodMap.get(label) || 0 }))
  ) as PeriodItem[]
  const peakLabel = periods.reduce((best, p) => (p.count > best.count ? p : best), periods[0]).label

  const goalStreak = longestStreak(goalDays, month)
  const demonStreak = longestStreak(demonDays, month)

  const base = {
    month,
    daysInMonth: daysInMonth(month),
    total: inMonth.length,
    goalCount: goals.length,
    demonCount: demons.length,
    activeDays: allDays.size,
    goalStreak,
    demonStreak,
    flowers: goalStreak,
    kaomoji: pickKaomoji(demonStreak),
    topGoals,
    periods,
    records: inMonth,
    peakLabel
  }

  return { ...base, message: buildMessage(base) }
}

function csvCell(v: string | number): string {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function csvRow(cells: (string | number)[]): string {
  return cells.map(csvCell).join(',')
}

/** 生成 CSV 文本（带 UTF-8 BOM，Excel / WPS / Numbers 打开中文不乱码） */
export function buildMonthlyCsv(report: MonthlyReport): string {
  const lines: string[] = []
  lines.push(csvRow(['修仙月报', report.month]))
  lines.push('')
  lines.push(csvRow(['指标', '数值']))
  lines.push(csvRow(['修炼总次数', report.total]))
  lines.push(csvRow(['目标记录', report.goalCount]))
  lines.push(csvRow(['心魔记录', report.demonCount]))
  lines.push(csvRow(['活跃天数', `${report.activeDays}/${report.daysInMonth}`]))
  lines.push(csvRow(['最长连续修炼', `${report.goalStreak} 天`]))
  lines.push(csvRow(['红梅', report.flowers]))
  lines.push(csvRow(['最长连续心魔', `${report.demonStreak} 天`]))
  lines.push('')
  lines.push(csvRow(['日期', '时间', '类型', '名称', '累计序号']))
  for (const r of report.records) {
    lines.push(
      csvRow([r.at.slice(0, 10), r.at.slice(11), r.type === 'goal' ? '目标' : '心魔', r.name, r.count])
    )
  }
  return '\ufeff' + lines.join('\r\n')
}
