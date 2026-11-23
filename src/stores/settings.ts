import { defineStore } from 'pinia'
import { DEFAULT_REALMS, DEFAULT_DEMONS, type RealmStage } from '@/logic/realms'

const STORAGE_KEY = 'nian-settings'

interface State {
  realms: RealmStage[]
  demons: RealmStage[]
  /** 演示模式：仅改变展示数据，不影响用户真实数据 */
  demo: boolean
  /** 演示场景 id：修行录 / 月报 / 修炼轨迹共用同一份演示数据 */
  demoScenario: string
  /** 首页圆圈的心魔按钮数量（默认 1） */
  habitCount: number
  /** 首页圆圈的目标按钮数量（默认 3） */
  goalCount: number
  /** 首页「添加目标」引导是否已被用户关掉 */
  guideDismissed: boolean
}

export const DEFAULT_HABIT_COUNT = 1
export const DEFAULT_GOAL_COUNT = 5
export const MAX_HOME_COUNT = 5

/** 数量限制在 1 ~ 5，非法值回落到默认值 */
export function clampHomeCount(n: unknown, fallback: number): number {
  if (n === null || n === undefined || n === '') return fallback
  const v = Math.round(Number(n))
  if (!Number.isFinite(v)) return fallback
  return Math.min(MAX_HOME_COUNT, Math.max(1, v))
}

function copy(list: RealmStage[]): RealmStage[] {
  return list.map((x) => ({ ...x }))
}

/** 旧版本的 5 段魔修境界自动迁移为当前 4 段 */
function migrateDemons(list: RealmStage[]): RealmStage[] {
  const same =
    list.length === DEFAULT_DEMONS.length &&
    list.every((s, i) => s && s.name === DEFAULT_DEMONS[i].name)
  return same ? copy(list) : copy(DEFAULT_DEMONS)
}

/**
 * 进阶设置：境界门槛配置 + 演示模式开关。
 * 默认值来自设计稿，允许用户修改后保存（保存前需二次确认）。
 */
export const useSettingsStore = defineStore('settings', {
  state: (): State => ({
    realms: copy(DEFAULT_REALMS),
    demons: copy(DEFAULT_DEMONS),
    demo: false,
    demoScenario: 'night',
    habitCount: DEFAULT_HABIT_COUNT,
    goalCount: DEFAULT_GOAL_COUNT,
    guideDismissed: false
  }),
  actions: {
    save(realms: RealmStage[], demons: RealmStage[]) {
      this.realms = copy(realms)
      this.demons = copy(demons)
      this.persist()
    },
    setDemo(on: boolean) {
      this.demo = on
      this.persist()
    },
    setDemoScenario(id: string) {
      this.demoScenario = id
      this.persist()
    },
    setHabitCount(n: number) {
      this.habitCount = clampHomeCount(n, DEFAULT_HABIT_COUNT)
      this.persist()
    },
    setGoalCount(n: number) {
      this.goalCount = clampHomeCount(n, DEFAULT_GOAL_COUNT)
      this.persist()
    },
    /** 用户选择「不用了」，本次之后不再打扰（清除全部数据时重置） */
    dismissGuide() {
      this.guideDismissed = true
      this.persist()
    },
    /** 恢复默认境界并关闭演示模式 */
    reset() {
      this.realms = copy(DEFAULT_REALMS)
      this.demons = copy(DEFAULT_DEMONS)
      this.demo = false
      this.demoScenario = 'night'
      this.habitCount = DEFAULT_HABIT_COUNT
      this.goalCount = DEFAULT_GOAL_COUNT
      this.guideDismissed = false
      this.persist()
    },
    restore() {
      try {
        const data = uni.getStorageSync(STORAGE_KEY)
        if (data && Array.isArray(data.realms) && data.realms.length) {
          this.realms = copy(data.realms)
        }
        if (data && Array.isArray(data.demons) && data.demons.length) {
          this.demons = migrateDemons(data.demons)
        }
        this.demo = !!(data && data.demo)
        this.demoScenario = typeof data?.demoScenario === 'string' ? data.demoScenario : 'night'
        // 旧版本只有一个 homeCount，迁移为目标数量；心魔数量用新默认值
        const legacy = data && data.homeCount
        this.goalCount = clampHomeCount(
          data && (data.goalCount ?? legacy),
          DEFAULT_GOAL_COUNT
        )
        this.habitCount = clampHomeCount(data && data.habitCount, DEFAULT_HABIT_COUNT)
        this.guideDismissed = !!(data && data.guideDismissed)
      } catch (e) {
        /* ignore */
      }
    },
    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, {
          realms: this.realms,
          demons: this.demons,
          demo: this.demo,
          demoScenario: this.demoScenario,
          habitCount: this.habitCount,
          goalCount: this.goalCount,
          guideDismissed: this.guideDismissed
        })
      } catch (e) {
        /* ignore */
      }
    }
  }
})
