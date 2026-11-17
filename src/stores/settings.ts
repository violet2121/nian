import { defineStore } from 'pinia'
import { DEFAULT_REALMS, DEFAULT_DEMONS, type RealmStage } from '@/logic/realms'

const STORAGE_KEY = 'nian-settings'

interface State {
  realms: RealmStage[]
  demons: RealmStage[]
}

function copy(list: RealmStage[]): RealmStage[] {
  return list.map((x) => ({ ...x }))
}

/**
 * 进阶设置：境界门槛配置。
 * 默认值来自设计稿，允许用户修改后保存（保存前需二次确认）。
 */
export const useSettingsStore = defineStore('settings', {
  state: (): State => ({
    realms: copy(DEFAULT_REALMS),
    demons: copy(DEFAULT_DEMONS)
  }),
  actions: {
    save(realms: RealmStage[], demons: RealmStage[]) {
      this.realms = copy(realms)
      this.demons = copy(demons)
      this.persist()
    },
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (data && Array.isArray(data.realms) && data.realms.length) {
          this.realms = copy(data.realms)
        }
        if (data && Array.isArray(data.demons) && data.demons.length) {
          this.demons = copy(data.demons)
        }
      } catch (e) {
        /* ignore */
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, { realms: this.realms, demons: this.demons })
      } catch (e) {
        /* ignore */
      }
    }
  }
})
