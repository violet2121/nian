import { defineStore } from 'pinia'
import {
  buildExport,
  createGoal,
  parseImport,
  type GoalItem,
  type GoalType
} from '@/logic/goals'

const STORAGE_KEY = 'nian-goals'

interface State {
  items: GoalItem[]
}

export interface ImportResult {
  added: number
  skipped: number
  error?: string
}

/**
 * 目标 / 坏习惯数据层，与视觉解耦。
 * items 顺序即展示顺序；每类前 3 项进入首页圆圈按钮。
 */
export const useGoalsStore = defineStore('goals', {
  state: (): State => ({
    items: []
  }),
  getters: {
    goals(state): GoalItem[] {
      return state.items.filter((i) => i.type === 'goal')
    },
    habits(state): GoalItem[] {
      return state.items.filter((i) => i.type === 'habit')
    },
    topGoals(): GoalItem[] {
      return this.goals.slice(0, 3)
    },
    topHabits(): GoalItem[] {
      return this.habits.slice(0, 3)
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
        if (Array.isArray(data)) {
          this.items = data.filter(
            (i: GoalItem) => i && typeof i.id === 'string' && typeof i.name === 'string'
          )
          this.normalize()
        }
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
