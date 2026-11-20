import { defineStore } from 'pinia'
import { cloudCall } from '@/utils/cloud'
import { useAuthStore } from '@/stores/auth'
import { nowText } from '@/utils/ui'

const STORAGE_KEY = 'nian-feedback'

export interface FeedbackItem {
  id: string
  content: string
  contact: string
  at: string
  synced: boolean
}

/**
 * 留言反馈 store：本地持久化 + 异步同步到 uniCloud。
 * 云端同步失败不影响本地保存（离线也可留言）。
 */
export const useFeedbackStore = defineStore('feedback', {
  state: () => ({ items: [] as FeedbackItem[] }),
  actions: {
    restore() {
      try {
        const d = uni.getStorageSync(STORAGE_KEY)
        if (Array.isArray(d)) this.items = d
      } catch (e) {
        /* ignore */
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, this.items)
      } catch (e) {
        /* ignore */
      }
    },
    /** 提交留言：本地立即保存，异步尝试同步到 uniCloud */
    async submit(content: string, contact: string) {
      const item: FeedbackItem = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        content: content.trim(),
        contact: contact.trim(),
        at: nowText(),
        synced: false
      }
      this.items.unshift(item)
      this.persist()
      this.syncSafe(item)
    },
    /** 同步到 uniCloud（submit-feedback 云函数）；失败静默，本地已保存 */
    async syncSafe(item: FeedbackItem) {
      try {
        const token = useAuthStore().token || undefined
        await cloudCall('submit-feedback', {
          content: item.content,
          contact: item.contact,
          token
        })
        item.synced = true
        this.persist()
      } catch (e) {
        /* 本地已保存，云端同步失败不阻断 */
      }
    }
  }
})
