import { defineStore } from 'pinia'
import { demonOf, locate, type RealmProgress } from '@/logic/realms'
import { useSettingsStore } from '@/stores/settings'

const STORAGE_KEY = 'nian-cultivation'

interface State {
  /** 累计修为 */
  total: number
  /** 魔气值：坏习惯扣分累计 */
  magic: number
  streak: number
}

/**
 * 修仙数据层：只关心累计修为、魔气值与连续天数，
 * 称号与进度完全由 settings 里的门槛配置推导。
 */
export const useCultivationStore = defineStore('cultivation', {
  state: (): State => ({
    total: 8,
    magic: 0,
    streak: 7
  }),
  getters: {
    progress(state): RealmProgress {
      return locate(useSettingsStore().realms, state.total)
    },
    realmName(): string {
      return this.progress.name
    },
    demonName(state): string | null {
      const stage = demonOf(useSettingsStore().demons, state.magic)
      return stage ? stage.name : null
    }
  },
  actions: {
    /** 增减一念；total 为 0 时不允许继续扣分 */
    applyDelta(delta: number): boolean {
      if (delta < 0 && this.total <= 0) return false
      this.total = Math.max(0, this.total + delta)
      if (delta < 0) this.magic += 1
      this.persist()
      return true
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, {
          total: this.total,
          magic: this.magic,
          streak: this.streak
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
        }
      } catch (e) {
        /* ignore */
      }
    }
  }
})
