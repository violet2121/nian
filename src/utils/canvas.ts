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

/* ------------------------------------------------------------------ *
 * 图表 canvas 上下文
 *
 * 小程序旧版 canvas（只给 canvas-id）是「原生组件」：绘制层永远压在
 * 页面最上方，且不会跟随页面 / 滚动容器滚动 —— 表现为滑动页面时图表
 * 停在原地、变成一块固定背景。改用 `type="2d"`（基础库 2.9.0+）走
 * 同层渲染后才是普通层内元素，跟随滚动。
 *
 * 2d 上下文的 API 与旧版不同（fillStyle 属性 vs setFillStyle 方法），
 * 这里把 2d 上下文包一层旧版 API，让三个图表组件共用同一份绘制代码。
 * ------------------------------------------------------------------ */

const FONT_FAMILY = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif'
const ctxCache = new Map<string, any>()

function wrap2dCtx(raw: any) {
  return {
    clearRect: (x: number, y: number, w: number, h: number) => raw.clearRect(x, y, w, h),
    beginPath: () => raw.beginPath(),
    closePath: () => raw.closePath(),
    moveTo: (x: number, y: number) => raw.moveTo(x, y),
    lineTo: (x: number, y: number) => raw.lineTo(x, y),
    arc: (x: number, y: number, r: number, s: number, e: number, ccw?: boolean) =>
      raw.arc(x, y, r, s, e, !!ccw),
    fill: () => raw.fill(),
    stroke: () => raw.stroke(),
    fillRect: (x: number, y: number, w: number, h: number) => raw.fillRect(x, y, w, h),
    fillText: (t: string, x: number, y: number) => raw.fillText(t, x, y),
    setLineDash: (segments: number[]) => raw.setLineDash(segments || []),
    setFillStyle: (v: string) => {
      raw.fillStyle = v
    },
    setStrokeStyle: (v: string) => {
      raw.strokeStyle = v
    },
    setLineWidth: (v: number) => {
      raw.lineWidth = v
    },
    setGlobalAlpha: (v: number) => {
      raw.globalAlpha = v
    },
    setFontSize: (v: number) => {
      raw.font = `${v}px ${FONT_FAMILY}`
    },
    setTextAlign: (v: string) => {
      raw.textAlign = v
    },
    /** 旧版 API 需要 draw() 提交，2d 是即时绘制 */
    draw: () => undefined
  }
}

/**
 * 取图表绘制上下文。同一 canvas 只创建一次，之后走缓存。
 * 小程序端是异步的（要先查节点），所以统一返回 Promise；拿不到节点时返回 null，
 * 下次数据变化会重试。
 */
export function getChartCtx(canvasId: string, proxy: any, w: number, h: number): Promise<any> {
  const hit = ctxCache.get(canvasId)
  if (hit) return Promise.resolve(hit)

  // #ifdef MP-WEIXIN
  return new Promise((resolve) => {
    // 节点可能还没渲染完（onMounted 里 nextTick 后立刻查也可能查不到），查不到就重试几次
    let left = 4
    const attempt = () => {
      const query: any = uni.createSelectorQuery().in(proxy)
      query
        .select('#' + canvasId)
        .fields({ node: true, size: true })
        .exec((res: any) => {
          const canvas = res && res[0] && res[0].node
          if (!canvas) {
            left -= 1
            if (left > 0) setTimeout(attempt, 60)
            else resolve(null)
            return
          }
          const dpr = uni.getSystemInfoSync().pixelRatio || 2
          canvas.width = Math.round(w * dpr)
          canvas.height = Math.round(h * dpr)
          const raw = canvas.getContext('2d')
          raw.scale(dpr, dpr)
          const ctx = wrap2dCtx(raw)
          ctxCache.set(canvasId, ctx)
          resolve(ctx)
        })
    }
    attempt()
  })
  // #endif

  // #ifndef MP-WEIXIN
  return Promise.resolve((uni as any).createCanvasContext(canvasId, proxy))
  // #endif
}

/** 画布被销毁（页面卸载 / 组件重建）时清缓存，避免复用到失效上下文 */
export function releaseChartCtx(canvasId: string) {
  ctxCache.delete(canvasId)
}
