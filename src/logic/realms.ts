export interface Realm {
  name: string
  sub: string
  need: number
}

/** 境界体系：need 为升至下一境界所需「念」数 */
export const REALMS: Realm[] = [
  { name: '凡人期', sub: '心念初起 · 静待花开', need: 12 },
  { name: '炼气期', sub: '气息渐稳 · 微光入怀', need: 20 },
  { name: '筑基期', sub: '根骨初成 · 心有山海', need: 30 },
  { name: '金丹期', sub: '内丹初凝 · 静水流深', need: 48 },
  { name: '元婴期', sub: '神念出窍 · 云开月明', need: 72 },
  { name: '化神期', sub: '与道合一 · 万念皆安', need: 9999 }
]

export interface RealmLocate {
  /** 当前境界下标 */
  index: number
  /** 当前境界的累计起点 */
  start: number
  /** 当前境界所需念数 */
  need: number
  /** 本境界内已累计念数 */
  into: number
  /** 进度百分比 0-100 */
  percent: number
}

/** 根据累计念数定位当前境界与进度 */
export function locate(total: number): RealmLocate {
  const value = Math.max(0, total)
  let acc = 0
  for (let i = 0; i < REALMS.length; i++) {
    const end = acc + REALMS[i].need
    if (value < end || i === REALMS.length - 1) {
      const into = value - acc
      const percent = Math.max(0, Math.min(100, (into / REALMS[i].need) * 100))
      return { index: i, start: acc, need: REALMS[i].need, into, percent }
    }
    acc = end
  }
  const last = REALMS.length - 1
  return { index: last, start: 0, need: REALMS[last].need, into: value, percent: 100 }
}
