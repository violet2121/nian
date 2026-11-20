import { defineStore } from 'pinia'
import {
  buildExport,
  createGoal,
  createInnerDemon,
  createInnerGoal,
  parseImport,
  sanitizeGoal,
  type GoalItem,
  type GoalType
} from '@/logic/goals'
import { createDemoGoals } from '@/logic/demo'
import { useSettingsStore } from '@/stores/settings'

const STORAGE_KEY = 'nian-goals'

interface State {
  /** 真实数据：目标 + 心魔（按类型分组连续排列） */
  items: GoalItem[]
  /** 系统默认目标「内功」：不可删除、不占首页按钮，点目标圆圈空白处 +1 */
  realInner: GoalItem
  /** 系统默认心魔「心魔」：与内功对称，点心魔圆圈空白处 -1 */
  realDemon: GoalItem
  /** 演示数据：进入演示模式时重置，修改只影响本次演示 */
  demoItems: GoalItem[]
  demoInner: GoalItem
  demoDemon: GoalItem
}

export interface ImportResult {
  added: number
  skipped: number
  error?: string
}

/**
 * 目标 / 心魔数据层，与视觉解耦。
 * items 顺序即展示顺序；每类排序靠前的若干项进入首页圆圈按钮（数量可配置）。
 * 演示模式下对外暴露 demo* 数据，所有增删改都落在演示数据上，真实数据不动。
 */
export const useGoalsStore = defineStore('goals', {
  state: (): State => ({
    items: [],
    realInner: createInnerGoal(),
    realDemon: createInnerDemon(),
    demoItems: createDemoGoals(),
    demoInner: createInnerGoal(),
    demoDemon: createInnerDemon()
  }),
  getters: {
    demoOn(): boolean {
      return useSettingsStore().demo
    },
    /** 当前生效的数据集 */
    active(state): GoalItem[] {
      return this.demoOn ? state.demoItems : state.items
    },
    goals(): GoalItem[] {
      return this.active.filter((i) => i.type === 'goal')
    },
    habits(): GoalItem[] {
      return this.active.filter((i) => i.type === 'habit')
    },
    count(): number {
      return this.active.length
    },
    inner(state): GoalItem {
      return this.demoOn ? state.demoInner : state.realInner
    },
    demon(state): GoalItem {
      return this.demoOn ? state.demoDemon : state.realDemon
    }
  },
  actions: {
    /** 演示模式：重新生成一份目标数据（含分数清零） */
    enterDemo() {
      this.demoItems = createDemoGoals()
      this.demoInner = createInnerGoal()
      this.demoDemon = createInnerDemon()
    },
    /** 写入当前生效的数据集 */
    setActive(list: GoalItem[]) {
      if (this.demoOn) this.demoItems = list
      else this.items = list
    },
    /** 只有真实数据需要落盘 */
    persist() {
      if (this.demoOn) return
      try {
        uni.setStorageSync(STORAGE_KEY, {
          items: this.items,
          inner: this.realInner,
          demon: this.realDemon
        })
      } catch (e) {
        /* ignore */
      }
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
        }
        const inner = data && !Array.isArray(data) ? data.inner : null
        if (inner && typeof inner.score === 'number') {
          this.realInner.score = Math.max(0, Math.round(inner.score))
        }
        const demon = data && !Array.isArray(data) ? data.demon : null
        if (demon && typeof demon.score === 'number') {
          this.realDemon.score = Math.max(0, Math.round(demon.score))
        }
      } catch (e) {
        /* ignore */
      }
    },
    add(input: { type: GoalType; name: string; mantra?: string; note?: string }) {
      const item = createGoal(input)
      if (item.type === 'goal') this.setActive([...this.goals, item, ...this.habits])
      else this.setActive([...this.goals, ...this.habits, item])
      this.persist()
      return item
    },
    update(id: string, patch: Partial<Pick<GoalItem, 'name' | 'mantra' | 'note'>>) {
      const item = this.active.find((i) => i.id === id)
      if (!item) return
      if (patch.name !== undefined) item.name = patch.name.slice(0, 10)
      if (patch.mantra !== undefined) item.mantra = patch.mantra.slice(0, 20)
      if (patch.note !== undefined) item.note = patch.note.slice(0, 150)
      this.persist()
    },
    remove(id: string) {
      this.setActive(this.active.filter((i) => i.id !== id))
      this.persist()
    },
    /** 首页点按一次，对应项目累计分数 +1（含系统内功），返回该项信息 */
    bumpScore(id: string): { name: string; type: GoalType; score: number } | null {
      const inner = this.inner
      if (id === inner.id) {
        inner.score += 1
        this.persist()
        return { name: inner.name, type: inner.type, score: inner.score }
      }
      const demon = this.demon
      if (id === demon.id) {
        demon.score += 1
        this.persist()
        return { name: demon.name, type: demon.type, score: demon.score }
      }
      const item = this.active.find((i) => i.id === id)
      if (!item) return null
      item.score += 1
      this.persist()
      return { name: item.name, type: item.type, score: item.score }
    },
    /** 清除全部目标与心魔（演示模式下只清演示数据） */
    clear() {
      this.setActive([])
      this.inner.score = 0
      this.demon.score = 0
      this.persist()
    },
    /** 累计次数清零（保留目标本身），用于清空修炼轨迹后重新计数 */
    resetScores() {
      this.active.forEach((i) => (i.score = 0))
      this.inner.score = 0
      this.demon.score = 0
      this.persist()
    },
    /** 同类内拖动排序 */
    moveWithinType(type: GoalType, from: number, to: number) {
      const list = type === 'goal' ? [...this.goals] : [...this.habits]
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return
      const [moved] = list.splice(from, 1)
      list.splice(to, 0, moved)
      this.setActive(type === 'goal' ? [...list, ...this.habits] : [...this.goals, ...list])
      this.persist()
    },
    exportJson(): string {
      return buildExport(this.items)
    },
    importJson(text: string): ImportResult {
      const { items, error } = parseImport(text)
      if (error) return { added: 0, skipped: 0, error }
      const exists = new Set(this.active.map((i) => i.id))
      const fresh = items.filter((i) => !exists.has(i.id))
      const skipped = items.length - fresh.length
      if (fresh.length) {
        this.setActive([...this.goals, ...this.habits, ...fresh])
        this.persist()
      }
      return { added: fresh.length, skipped }
    }
  }
})
