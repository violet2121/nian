import { defineStore } from 'pinia'
import { REALMS, locate, type RealmLocate } from '@/logic/realms'

const STORAGE_KEY = 'nian-cultivation'

interface State {
  total: number
  streak: number
}

/**
 * 修仙数据层：与视觉/皮肤完全解耦。
 * 只关心累计念数 total、连续天数 streak，以及境界进度推导。
 */
export const useCultivationStore = defineStore('cultivation', {
  state: (): State => ({
    total: 8,
    streak: 7
  }),
  getters: {
    realm(state) {
      return REALMS[locate(state.total).index]
    },
    progress(state): RealmLocate {
      return locate(state.total)
    },
    percent(state): number {
      return locate(state.total).percent
    }
  },
  actions: {
    /** 增减一念；返回是否成功（total 为 0 时不允许继续 -1） */
    applyDelta(delta: number): boolean {
      if (delta < 0 && this.total <= 0) return false
      this.total = Math.max(0, this.total + delta)
      this.persist()
      return true
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, { total: this.total, streak: this.streak })
      } catch (e) {
        /* ignore */
      }
    },
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (data && typeof data.total === 'number') {
          this.total = data.total
          this.streak = data.streak ?? this.streak
        }
      } catch (e) {
        /* ignore */
      }
    }
  }
})
