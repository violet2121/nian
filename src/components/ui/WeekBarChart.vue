<script setup lang="ts">
/**
 * 七日对比柱状图：修为（金色）/ 心魔（青色）分组柱。
 * 点击某一天可选中查看明细；断签画云，未启/未来画迷雾。
 */
import { getCurrentInstance, nextTick, onMounted, onUnmounted, watch } from 'vue'
import type { WeekDay } from '@/logic/weekly'
import { getChartCtx, releaseChartCtx, tapPoint } from '@/utils/canvas'

const props = defineProps<{
  days: WeekDay[]
  showGoal: boolean
  showDemon: boolean
  selected: number
}>()

const emit = defineEmits<{ (e: 'select', index: number): void }>()

const canvasId = `week-bars-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`
const instance = getCurrentInstance()
const sys = uni.getSystemInfoSync()
const W = Math.max(250, (sys.windowWidth || 375) - 68)
const H = 190

const GOLD = '#d9a441'
const CYAN = '#537363'
const PAD_L = 26
const PAD_R = 12
const PAD_T = 12
const PAD_B = 32

let rect = { left: 0, top: 0 }

function draw() {
  if (!props.days.length) return
  getChartCtx(canvasId, instance?.proxy, W, H).then((ctx) => {
    if (ctx) paint(ctx)
  })
}

function paint(ctx: any) {
  const innerW = W - PAD_L - PAD_R
  const baseline = H - PAD_B
  const groupW = innerW / 7

  const maxValue = Math.max(
    1,
    ...props.days.map((d) => Math.max(props.showGoal ? d.goal : 0, props.showDemon ? d.demon : 0))
  )
  const plotH = baseline - PAD_T

  ctx.clearRect(0, 0, W, H)

  // 迷雾
  props.days.forEach((d, i) => {
    if (d.status !== 'mist') return
    ctx.setFillStyle('rgba(186, 180, 168, 0.14)')
    ctx.fillRect(PAD_L + groupW * i + 2, PAD_T, groupW - 4, plotH)
  })

  // 选中背景
  if (props.selected >= 0 && props.selected < 7) {
    ctx.setFillStyle('rgba(217, 164, 65, 0.08)')
    ctx.fillRect(PAD_L + groupW * props.selected + 1, PAD_T, groupW - 2, plotH)
  }

  // 网格 + 左侧刻度
  ctx.setTextAlign('right')
  for (let k = 0; k <= 3; k++) {
    const ratio = k / 3
    const y = baseline - plotH * ratio
    ctx.setStrokeStyle('rgba(158, 148, 132, 0.18)')
    ctx.setLineWidth(1)
    ctx.beginPath()
    ctx.moveTo(PAD_L, y)
    ctx.lineTo(W - PAD_R, y)
    ctx.stroke()
    ctx.setFontSize(8.5)
    ctx.setFillStyle('rgba(150, 142, 130, 0.7)')
    ctx.fillText(String(Math.round(maxValue * ratio)), PAD_L - 5, y + 3)
  }

  const barW = Math.min(9, groupW / 3.4)
  const gap = 3

  props.days.forEach((d, i) => {
    const cx = PAD_L + groupW * (i + 0.5)
    if (d.status === 'mist') return

    if (d.status === 'void') {
      const x = cx
      const y = baseline - 26
      ctx.setFillStyle('rgba(146, 141, 132, 0.55)')
      ctx.beginPath()
      ctx.arc(x - 6, y + 2, 5, 0, Math.PI * 2)
      ctx.arc(x, y - 2, 6.5, 0, Math.PI * 2)
      ctx.arc(x + 6.5, y + 2, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.setFontSize(8)
      ctx.setTextAlign('center')
      ctx.setFillStyle('rgba(140, 134, 124, 0.85)')
      ctx.fillText('断签', cx, baseline - 6)
      return
    }

    const bars: { v: number; color: string }[] = []
    if (props.showGoal) bars.push({ v: d.goal, color: GOLD })
    if (props.showDemon) bars.push({ v: d.demon, color: CYAN })

    const totalW = bars.length * barW + (bars.length - 1) * gap
    bars.forEach((b, j) => {
      const x = cx - totalW / 2 + j * (barW + gap)
      const h = Math.max(b.v > 0 ? 2 : 0, (b.v / maxValue) * plotH)
      if (h <= 0) return
      ctx.setFillStyle(b.color)
      ctx.fillRect(x, baseline - h, barW, h)
      if (b.v > 0) {
        ctx.setFontSize(8)
        ctx.setTextAlign('center')
        ctx.setFillStyle('rgba(122, 110, 94, 0.85)')
        ctx.fillText(String(b.v), x + barW / 2, baseline - h - 3)
      }
    })
  })

  // 零轴
  ctx.setStrokeStyle('rgba(158, 148, 132, 0.4)')
  ctx.beginPath()
  ctx.moveTo(PAD_L, baseline)
  ctx.lineTo(W - PAD_R, baseline)
  ctx.stroke()

  // X 轴
  props.days.forEach((d, i) => {
    const cx = PAD_L + groupW * (i + 0.5)
    ctx.setFontSize(10)
    ctx.setTextAlign('center')
    ctx.setFillStyle(
      props.selected === i ? '#8a6a2f' : d.status === 'mist' ? 'rgba(150, 142, 130, 0.45)' : 'rgba(122, 110, 94, 0.9)'
    )
    ctx.fillText(d.label, cx, H - 14)
    if (d.status !== 'mist') {
      ctx.setFontSize(8.5)
      ctx.setFillStyle('rgba(150, 142, 130, 0.7)')
      ctx.fillText(String(d.dayNum), cx, H - 3)
    }
  })

  ctx.draw()
}

function onTap(e: any) {
  const p = tapPoint(e)
  if (!p) return
  const x = p.relative ? p.x : p.x - rect.left
  const innerW = W - PAD_L - PAD_R
  const idx = Math.floor((x - PAD_L) / (innerW / 7))
  if (idx < 0 || idx > 6) return
  emit('select', idx)
}

onMounted(() => {
  nextTick(draw)
  uni
    .createSelectorQuery()
    .in(instance?.proxy as any)
    .select('#' + canvasId)
    .boundingClientRect((r: any) => {
      if (r) rect = { left: r.left || 0, top: r.top || 0 }
    })
    .exec()
})

onUnmounted(() => releaseChartCtx(canvasId))

watch(
  () => [props.days, props.showGoal, props.showDemon, props.selected],
  () => nextTick(draw),
  { deep: true }
)
</script>

<template>
  <!-- 小程序必须用 type="2d"（同层渲染），旧版 canvas 是原生组件，不跟页面滚动 -->
  <!-- #ifdef MP-WEIXIN -->
  <canvas
    :id="canvasId"
    type="2d"
    class="chart"
    :style="{ width: W + 'px', height: H + 'px' }"
    @touchend="onTap"
  />
  <!-- #endif -->
  <!-- #ifndef MP-WEIXIN -->
  <canvas
    :id="canvasId"
    :canvas-id="canvasId"
    class="chart"
    :style="{ width: W + 'px', height: H + 'px' }"
    @touchend="onTap"
  />
  <!-- #endif -->
</template>

<style scoped>
.chart {
  display: block;
  margin: 4px auto 0;
}
</style>
