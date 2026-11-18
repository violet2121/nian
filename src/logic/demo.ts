/** 演示模式：仅用于展示，不写入、不覆盖用户真实数据 */
import type { GoalItem } from '@/logic/goals'

export const DEMO_STATS = {
  total: 126,
  magic: 12,
  streak: 21
}

const DEMO_CREATED_AT = '2026-11-16 22:30:30'

export const DEMO_GOALS: GoalItem[] = [
  {
    id: 'demo_h1',
    type: 'habit',
    name: '熬夜',
    mantra: '早睡，是最好的修行',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  },
  {
    id: 'demo_h2',
    type: 'habit',
    name: '甜食',
    mantra: '口欲一时，道心一世',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  },
  {
    id: 'demo_h3',
    type: 'habit',
    name: '拖延',
    mantra: '此刻即是最好的时辰',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  },
  {
    id: 'demo_g1',
    type: 'goal',
    name: '读书',
    mantra: '每天一页，也是前进',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  },
  {
    id: 'demo_g2',
    type: 'goal',
    name: '健身',
    mantra: '身体是修行的炉鼎',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  },
  {
    id: 'demo_g3',
    type: 'goal',
    name: '冥想',
    mantra: '静坐一刻，心自清明',
    note: '',
    createdAt: DEMO_CREATED_AT,
    score: 0
  }
]

/** 按类型取演示数据（保持与真实数据相同的顺序语义） */
export function demoOf(type: 'goal' | 'habit', limit = 3): GoalItem[] {
  return DEMO_GOALS.filter((i) => i.type === type).slice(0, limit)
}
