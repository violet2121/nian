import { defineStore } from 'pinia'
import {
  buildHistoryExport,
  createRecord,
  HISTORY_LIMIT,
  parseHistoryImport,
  sanitizeRecord,
  type HistoryRecord
} from '@/logic/history'
import type { GoalType } from '@/logic/goals'

const STORAGE_KEY = 'nian-history'

interface State {
  /** 最新记录在最前 */
  records: HistoryRecord[]
}

export interface HistoryImportResult {
  added: number
  skipped: number
  error?: string
}

/**
 * 修炼轨迹数据层：只负责记录与读写，展示交给 HistoryPane。
 */
export const useHistoryStore = defineStore('history', {
  state: (): State => ({
    records: []
  }),
  getters: {
    count(state): number {
      return state.records.length
    }
  },
  actions: {
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (Array.isArray(data)) {
          this.records = data
            .map((i: unknown) => sanitizeRecord(i))
            .filter((i): i is HistoryRecord => !!i)
            .slice(0, HISTORY_LIMIT)
        }
      } catch (e) {
        /* ignore */
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, this.records)
      } catch (e) {
        /* ignore */
      }
    },
    /** 新增一条记录：最新的排在最前 */
    add(input: { type: GoalType; name: string; count: number }) {
      this.records.unshift(createRecord(input))
      if (this.records.length > HISTORY_LIMIT) this.records.length = HISTORY_LIMIT
      this.persist()
    },
    clear() {
      this.records = []
      this.persist()
    },
    exportJson(): string {
      return buildHistoryExport(this.records)
    },
    importJson(text: string): HistoryImportResult {
      const { records, error } = parseHistoryImport(text)
      if (error) return { added: 0, skipped: 0, error }
      const exists = new Set(this.records.map((r) => r.id))
      const fresh = records.filter((r) => !exists.has(r.id))
      if (fresh.length) {
        this.records = [...this.records, ...fresh]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, HISTORY_LIMIT)
        this.persist()
      }
      return { added: fresh.length, skipped: records.length - fresh.length }
    }
  }
})
