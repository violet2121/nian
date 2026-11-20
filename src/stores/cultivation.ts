import { defineStore } from 'pinia'
import { demonOf, locate, type RealmProgress } from '@/logic/realms'
import { DEMO_STATS } from '@/logic/demo'
import { useSettingsStore } from '@/stores/settings'
import { nowText, toTimeText } from '@/utils/ui'

const STORAGE_KEY = 'nian-cultivation'

interface State {
  /** 累计修为 */
  total: number
  /** 魔气值：心魔扣分累计 */
  magic: number
  streak: number
  /** 最近一次 +1 / −1 的本地时间文本 */
  lastActionAt: string
  /** 演示模式下的会话数据，不落盘 */
  demoTotal: number
  demoMagic: number
  demoStreak: number
  demoLastAt: string
}

/**
 * 修仙数据层：只关心累计修为、魔气值与连续天数，
 * 称号与进度完全由 settings 里的门槛配置推导。
 * 演示模式下对外展示 view* 系列派生值，用户真实数据保持不变。
 */
export const useCultivationStore = defineStore('cultivation', {
  state: (): State => ({
    total: 8,
    magic: 0,
    streak: 7,
    lastActionAt: '',
    demoTotal: DEMO_STATS.total,
    demoMagic: DEMO_STATS.magic,
    demoStreak: DEMO_STATS.streak,
    demoLastAt: '2026-11-16 22:30:30'
  }),
  getters: {
    demoOn(): boolean {
      return useSettingsStore().demo
    },
    viewTotal(state): number {
      return this.demoOn ? state.demoTotal : state.total
    },
    viewMagic(state): number {
      return this.demoOn ? state.demoMagic : state.magic
    },
    viewStreak(state): number {
      return this.demoOn ? state.demoStreak : state.streak
    },
    viewLastAt(state): string {
      return this.demoOn ? state.demoLastAt : state.lastActionAt
    },
    progress(): RealmProgress {
      const p = locate(useSettingsStore().realms, this.viewTotal)
      // 修为为负：直接显示入魔，进度停在 0
      if (this.viewTotal < 0) return { ...p, index: 0, name: '入魔', into: 0, percent: 0 }
      return p
    },
    realmName(): string {
      // 修为为负即已入魔，称号不再显示凡人
      if (this.viewTotal < 0) return '入魔'
      return this.progress.name
    },
    demonName(): string | null {
      const stage = demonOf(useSettingsStore().demons, this.viewMagic)
      return stage ? stage.name : null
    }
  },
  actions: {
    /** 增减一念；total 为 0 时不允许继续扣分 */
    /** 增减一念；修为可扣成负数，负数即视为入魔 */
    applyDelta(delta: number): boolean {
      if (this.demoOn) {
        // 修为允许变负；心魔扣分同时累加魔气（入魔进度）
        this.demoTotal += delta
        if (delta < 0) this.demoMagic += 1
        this.demoLastAt = nowText()
        return true
      }
      this.total += delta
      if (delta < 0) this.magic += 1
      this.lastActionAt = nowText()
      this.persist()
      return true
    },
    /** 演示数据重置：每次打开演示模式都回到初始值 */
    resetDemo() {
      this.demoTotal = DEMO_STATS.total
      this.demoMagic = DEMO_STATS.magic
      this.demoStreak = DEMO_STATS.streak
      this.demoLastAt = '2026-11-16 22:30:30'
    },
    /** 清除全部数据 */
    clear() {
      this.total = 0
      this.magic = 0
      this.streak = 0
      this.lastActionAt = ''
      this.demoTotal = DEMO_STATS.total
      this.demoMagic = DEMO_STATS.magic
      this.demoStreak = DEMO_STATS.streak
      this.demoLastAt = ''
      this.persist()
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, {
          total: this.total,
          magic: this.magic,
          streak: this.streak,
          lastActionAt: this.lastActionAt
        })
      } catch (e) {
        /* ignore */
      }
    },
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (data && typeof data.total === 'number') {
          this.total = data.total
          this.magic = typeof data.magic === 'number' ? data.magic : 0
          this.streak = data.streak ?? this.streak
          this.lastActionAt = data.lastActionAt ? toTimeText(data.lastActionAt) : ''
        }
      } catch (e) {
        /* ignore */
      }
    }
  }
})
