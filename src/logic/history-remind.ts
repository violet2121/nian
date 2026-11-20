/**
 * 修炼记录备份提醒：每天首次打开检测一次，达到阈值才提示导出。
 * 导出成功后记录「已导出条数」，下次要再增长 HISTORY_REMIND_STEP 条才会再次提醒。
 */
import { HISTORY_REMIND_STEP } from '@/config/history'

const STORAGE_KEY = 'nian-history-remind'

interface RemindState {
  /** 上次成功导出的条数 */
  exportedCount: number
  /** 上次检测日期，格式 YYYY-MM-DD */
  lastDay: string
}

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function readState(): RemindState {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    if (raw && typeof raw === 'object') {
      return {
        exportedCount: Number(raw.exportedCount) || 0,
        lastDay: typeof raw.lastDay === 'string' ? raw.lastDay : ''
      }
    }
  } catch (e) {
    /* ignore */
  }
  return { exportedCount: 0, lastDay: '' }
}

function writeState(state: RemindState) {
  try {
    uni.setStorageSync(STORAGE_KEY, state)
  } catch (e) {
    /* ignore */
  }
}

/** 当前的下次提醒阈值（已导出条数 + 增长阈值） */
export function nextRemindAt(): number {
  return readState().exportedCount + HISTORY_REMIND_STEP
}

/**
 * 每天首次调用一次：当天已检测过则返回 false。
 * 未达到阈值时也会记录当天日期，避免同一天反复检查。
 */
export function takeDailyRemind(total: number): boolean {
  const state = readState()
  const day = today()
  if (state.lastDay === day) return false
  writeState({ ...state, lastDay: day })
  return total >= state.exportedCount + HISTORY_REMIND_STEP
}

/** 导出成功后调用，记录本次导出的条数 */
export function markExported(count: number) {
  writeState({ ...readState(), exportedCount: count })
}
