import { defineStore } from 'pinia'
import {
  cloneDefaults,
  createQuote,
  DEFAULT_COLOR,
  sanitizeQuote,
  type Quote
} from '@/logic/quotes'

const STORAGE_KEY = 'nian-quotes'
const LIMIT_KEY = 'nian-quotes:home-limit'
/** 首页轮播条数：默认 5，允许 1~10 */
export const HOME_LIMIT_DEFAULT = 5
export const HOME_LIMIT_MIN = 1
export const HOME_LIMIT_MAX = 10

interface State {
  items: Quote[]
  restored: boolean
  /** 首页最多轮播几条（取列表前 N 条） */
  homeLimit: number
}

/**
 * 心法（语录）数据层。
 * items 顺序即展示顺序，新增的排在最前面，同时驱动首页轮播。
 */
export const useQuotesStore = defineStore('quotes', {
  state: (): State => ({
    items: cloneDefaults(),
    restored: false,
    homeLimit: HOME_LIMIT_DEFAULT
  }),
  getters: {
    count: (s) => s.items.length
  },
  actions: {
    /** force 用于导入备份后重新读缓存 */
    restore(force = false) {
      if (this.restored && !force) return
      this.restored = true
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (Array.isArray(data)) {
          // 用户可能删光了，空数组也要尊重
          this.items = data.map(sanitizeQuote).filter((q): q is Quote => !!q)
        } else if (!force) {
          // 首次启动：写入内置心法
          this.persist()
        }
        const saved = Number(uni.getStorageSync(LIMIT_KEY))
        if (Number.isFinite(saved) && saved > 0) this.setHomeLimit(saved, false)
      } catch (e) {
        /* ignore */
      }
    },
    /** 设置首页轮播条数（1~10） */
    setHomeLimit(n: number, save = true) {
      const v = Math.min(HOME_LIMIT_MAX, Math.max(HOME_LIMIT_MIN, Math.round(n) || HOME_LIMIT_DEFAULT))
      this.homeLimit = v
      if (save) {
        try {
          uni.setStorageSync(LIMIT_KEY, v)
        } catch (e) {
          /* ignore */
        }
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, this.items)
      } catch (e) {
        /* ignore */
      }
    },
    /** 新增：最新的排最上面，并返回新条目 */
    add(text: string, color = DEFAULT_COLOR): Quote | null {
      const t = text.trim()
      if (!t) return null
      const item = createQuote(t, color)
      this.items = [item, ...this.items]
      this.persist()
      return item
    },
    update(id: string, patch: { text?: string; color?: string }) {
      const item = this.items.find((q) => q.id === id)
      if (!item) return
      if (patch.text !== undefined) item.text = patch.text.trim() || item.text
      if (patch.color !== undefined) item.color = patch.color
      this.persist()
    },
    remove(id: string) {
      this.items = this.items.filter((q) => q.id !== id)
      this.persist()
    },
    removeMany(ids: string[]) {
      const set = new Set(ids)
      this.items = this.items.filter((q) => !set.has(q.id))
      this.persist()
    },
    move(from: number, to: number) {
      if (from === to || from < 0 || to < 0 || from >= this.items.length || to >= this.items.length) return
      const list = [...this.items]
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      this.items = list
      this.persist()
    },
    resetToDefaults() {
      this.items = cloneDefaults()
      this.persist()
    }
  }
})
