import { defineStore } from 'pinia'
import {
  buildHistoryExport,
  createRecord,
  parseHistoryImport,
  sanitizeRecord,
  type HistoryRecord
} from '@/logic/history'
import { HISTORY_LIMIT } from '@/config/history'
import type { GoalType } from '@/logic/goals'

/** 旧版单 key（仅用于迁移），全量备份也用它承载修炼记录 */
export const LEGACY_HISTORY_KEY = 'nian-history'
/** 分片元信息：记录分片数量 */
export const HISTORY_META_KEY = 'nian-history:meta'
/** 每个分片的记录条数：1000 条约 130KB，低于小程序单 key 1MB 限制 */
const CHUNK_SIZE = 1000

export function historyChunkKey(index: number): string {
  return `nian-history:v2:${index}`
}

/** 防抖写入：连续点击时合并成一次落盘 */
let persistTimer: ReturnType<typeof setTimeout> | null = null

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
        const total = Number(uni.getStorageSync(HISTORY_META_KEY)) || 0
        if (total > 0) {
          const all: unknown[] = []
          for (let i = 0; i < total; i++) {
            const part = uni.getStorageSync(historyChunkKey(i))
            if (Array.isArray(part)) all.push(...part)
          }
          this.records = all
            .map((i: unknown) => sanitizeRecord(i))
            .filter((i): i is HistoryRecord => !!i)
            .slice(0, HISTORY_LIMIT)
          return
        }
        // 迁移旧版单 key 数据
        const legacy = uni.getStorageSync(LEGACY_HISTORY_KEY)
        if (Array.isArray(legacy)) {
          this.records = legacy
            .map((i: unknown) => sanitizeRecord(i))
            .filter((i): i is HistoryRecord => !!i)
            .slice(0, HISTORY_LIMIT)
          this.persistNow()
          uni.removeStorageSync(LEGACY_HISTORY_KEY)
        }
      } catch (e) {
        /* ignore */
      }
    },
    /** 立即写入缓存（清空、导入等不可丢的操作走这里） */
    persistNow() {
      if (persistTimer) {
        clearTimeout(persistTimer)
        persistTimer = null
      }
      this.writeChunks()
    },
    /** 防抖写入：300ms 内的多次新增只写一次盘 */
    persist() {
      if (persistTimer) clearTimeout(persistTimer)
      persistTimer = setTimeout(() => {
        persistTimer = null
        this.writeChunks()
      }, 300)
    },
    /**
     * 分片写入：每 1000 条一个 key。
     * 小程序单个 key 上限 1MB，10000 条放一个 key 会写失败，必须拆分。
     */
    writeChunks() {
      try {
        const prev = Number(uni.getStorageSync(HISTORY_META_KEY)) || 0
        const total = Math.ceil(this.records.length / CHUNK_SIZE)
        for (let i = 0; i < total; i++) {
          uni.setStorageSync(historyChunkKey(i), this.records.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE))
        }
        uni.setStorageSync(HISTORY_META_KEY, total)
        // 记录变少后清掉多余分片
        for (let i = total; i < prev; i++) uni.removeStorageSync(historyChunkKey(i))
        uni.removeStorageSync(LEGACY_HISTORY_KEY)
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
      this.persistNow()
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
        this.persistNow()
      }
      return { added: fresh.length, skipped: records.length - fresh.length }
    }
  }
})
