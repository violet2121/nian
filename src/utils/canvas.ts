/** 读取 canvas 触摸点。小程序/App 直接给相对坐标，H5 给的是 client 坐标。 */
export interface TapPoint {
  x: number
  y: number
  /** true 表示已经相对 canvas 左上角 */
  relative: boolean
}

export function tapPoint(e: any): TapPoint | null {
  const t = (e?.touches && e.touches[0]) || (e?.changedTouches && e.changedTouches[0]) || e?.detail
  if (!t) return null
  if (typeof t.x === 'number' && typeof t.y === 'number') {
    return { x: t.x, y: t.y, relative: true }
  }
  if (typeof t.clientX === 'number') {
    return { x: t.clientX, y: t.clientY, relative: false }
  }
  if (typeof t.offsetX === 'number') {
    return { x: t.offsetX, y: t.offsetY, relative: true }
  }
  return null
}
