import { defineStore } from 'pinia'
import {
  buildExport,
  createGoal,
  createInnerGoal,
  parseImport,
  sanitizeGoal,
  type GoalItem,
  type GoalType
} from '@/logic/goals'

const STORAGE_KEY = 'nian-goals'

interface State {
  items: GoalItem[]
  /** 系统默认目标「内功」：不可删除、不占首页按钮，点目标圆圈空白处 +1 */
  inner: GoalItem
}

export interface ImportResult {
  added: number
  skipped: number
  error?: string
}

/**
 * 目标 / 心魔数据层，与视觉解耦。
 * items 顺序即展示顺序；每类排序靠前的若干项进入首页圆圈按钮（数量可配置）。
 */
export const useGoalsStore = defineStore('goals', {
  state: (): State => ({
    items: [],
    inner: createInnerGoal()
  }),
  getters: {
    goals(state): GoalItem[] {
      return state.items.filter((i) => i.type === 'goal')
    },
    habits(state): GoalItem[] {
      return state.items.filter((i) => i.type === 'habit')
    },
    count(): number {
      return this.items.length
    }
  },
  actions: {
    /** 按类型分组存储，保证同类顺序稳定 */
    normalize() {
      this.items = [...this.goals, ...this.habits]
    },
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        // 兼容旧版本：早期直接存数组，现在存 { items, inner }
        const list: unknown[] | null = Array.isArray(data)
          ? data
          : data && Array.isArray(data.items)
            ? data.items
            : null
        if (list) {
          // 走一遍清洗：兼容旧版本的时间戳字段与缺失的分数
          this.items = list
            .map((i: unknown) => sanitizeGoal(i))
            .filter((i): i is GoalItem => !!i)
          this.normalize()
        }
        const inner = data && !Array.isArray(data) ? data.inner : null
        if (inner && typeof inner.score === 'number') {
          this.inner.score = Math.max(0, Math.round(inner.score))
        }
      } catch (e) {
        /* ignore */
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, { items: this.items, inner: this.inner })
      } catch (e) {
        /* ignore */
      }
    },
    add(input: { type: GoalType; name: string; mantra?: string; note?: string }) {
      const item = createGoal(input)
      if (item.type === 'goal') this.items = [...this.goals, item, ...this.habits]
      else this.items = [...this.goals, ...this.habits, item]
      this.persist()
      return item
    },
    update(id: string, patch: Partial<Pick<GoalItem, 'name' | 'mantra' | 'note'>>) {
      const item = this.items.find((i) => i.id === id)
      if (!item) return
      if (patch.name !== undefined) item.name = patch.name.slice(0, 5)
      if (patch.mantra !== undefined) item.mantra = patch.mantra.slice(0, 20)
      if (patch.note !== undefined) item.note = patch.note.slice(0, 150)
      this.persist()
    },
    remove(id: string) {
      this.items = this.items.filter((i) => i.id !== id)
      this.persist()
    },
    /** 首页点按一次，对应项目累计分数 +1（含系统内功），返回该项信息 */
    bumpScore(id: string): { name: string; type: GoalType; score: number } | null {
      if (id === this.inner.id) {
        this.inner.score += 1
        this.persist()
        return { name: this.inner.name, type: this.inner.type, score: this.inner.score }
      }
      const item = this.items.find((i) => i.id === id)
      if (!item) return null
      item.score += 1
      this.persist()
      return { name: item.name, type: item.type, score: item.score }
    },
    /** 清除全部目标与心魔 */
    clear() {
      this.items = []
      this.inner.score = 0
      this.persist()
    },
    /** 累计次数清零（保留目标本身），用于清空修炼轨迹后重新计数 */
    resetScores() {
      this.items.forEach((i) => (i.score = 0))
      this.inner.score = 0
      this.persist()
    },
    /** 同类内拖动排序 */
    moveWithinType(type: GoalType, from: number, to: number) {
      const list = type === 'goal' ? [...this.goals] : [...this.habits]
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      this.items = type === 'goal' ? [...list, ...this.habits] : [...this.goals, ...list]
      this.persist()
    },
    exportJson(): string {
      return buildExport(this.items)
    },
    importJson(text: string): ImportResult {
      const { items, error } = parseImport(text)
      if (error) return { added: 0, skipped: 0, error }
      const exists = new Set(this.items.map((i) => i.id))
      const fresh = items.filter((i) => !exists.has(i.id))
      const skipped = items.length - fresh.length
      if (fresh.length) {
        this.items = [...this.goals, ...this.habits, ...fresh]
        this.persist()
      }
      return { added: fresh.length, skipped }
    }
  }
})
