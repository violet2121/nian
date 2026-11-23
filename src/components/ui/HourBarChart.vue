<script setup lang="ts">
/** 24 小时分布单色柱状图（修为 / 心魔共用，颜色由父级传入）。 */
import { getCurrentInstance, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { getChartCtx, releaseChartCtx } from '@/utils/canvas'

const props = defineProps<{
  values: number[]
  color: string
}>()

const canvasId = `hours-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`
const instance = getCurrentInstance()
const sys = uni.getSystemInfoSync()
const W = Math.max(240, (sys.windowWidth || 375) - 68)
const H = 142
const PAD_L = 22
const PAD_R = 8
const PAD_T = 18
const PAD_B = 22

function draw() {
  getChartCtx(canvasId, instance?.proxy, W, H).then((ctx) => {
    if (ctx) paint(ctx)
  })
}

function paint(ctx: any) {
  const innerW = W - PAD_L - PAD_R
  const baseline = H - PAD_B
  const plotH = baseline - PAD_T
  const max = Math.max(1, ...props.values)
  const slot = innerW / 24
  const barW = Math.max(3, slot * 0.58)

  ctx.clearRect(0, 0, W, H)

  ctx.setLineDash([3, 4], 0)
  for (let k = 1; k <= 2; k++) {
    const y = baseline - (plotH / 2) * k
    ctx.setStrokeStyle('rgba(158, 148, 132, 0.16)')
    ctx.setLineWidth(1)
    ctx.beginPath()
    ctx.moveTo(PAD_L, y)
    ctx.lineTo(W - PAD_R, y)
    ctx.stroke()
  }
  ctx.setLineDash([], 0)

  let maxIdx = -1
  props.values.forEach((v, i) => {
    if (v > 0 && (maxIdx < 0 || v > props.values[maxIdx])) maxIdx = i
  })

  props.values.forEach((v, i) => {
    if (!v) return
    const h = Math.max(2, (v / max) * plotH)
    const x = PAD_L + slot * i + (slot - barW) / 2
    ctx.setGlobalAlpha(i === maxIdx ? 1 : 0.72)
    ctx.setFillStyle(props.color)
    ctx.fillRect(x, baseline - h, barW, h)
    ctx.setGlobalAlpha(1)
  })

  // 零轴
  ctx.setStrokeStyle('rgba(158, 148, 132, 0.35)')
  ctx.beginPath()
  ctx.moveTo(PAD_L, baseline)
  ctx.lineTo(W - PAD_R, baseline)
  ctx.stroke()

  // 最大值数字
  if (maxIdx >= 0) {
    const v = props.values[maxIdx]
    const h = Math.max(2, (v / max) * plotH)
    const x = PAD_L + slot * maxIdx + slot / 2
    ctx.setFontSize(8.5)
    ctx.setTextAlign('center')
    ctx.setFillStyle('rgba(110, 100, 86, 0.85)')
    ctx.fillText(String(v), x, baseline - h - 4)
  }

  // X 轴：0 / 6 / 12 / 18 / 23
  const marks = [0, 6, 12, 18, 23]
  ctx.setFontSize(8.5)
  ctx.setTextAlign('center')
  ctx.setFillStyle('rgba(150, 142, 130, 0.75)')
  marks.forEach((h) => ctx.fillText(String(h), PAD_L + slot * (h + 0.5), H - 6))

  if (maxIdx < 0) {
    ctx.setFontSize(10)
    ctx.setFillStyle('rgba(150, 142, 130, 0.7)')
    ctx.setTextAlign('center')
    ctx.fillText('本时段暂无记录', W / 2, PAD_T + plotH / 2)
  }

  ctx.draw()
}

onMounted(() => nextTick(draw))
onUnmounted(() => releaseChartCtx(canvasId))
watch(
  () => [props.values, props.color],
  () => nextTick(draw),
  { deep: true }
)
</script>

<template>
  <!-- 小程序必须用 type="2d"（同层渲染），旧版 canvas 是原生组件，不跟页面滚动 -->
  <!-- #ifdef MP-WEIXIN -->
  <canvas :id="canvasId" type="2d" class="hours" :style="{ width: W + 'px', height: H + 'px' }" />
  <!-- #endif -->
  <!-- #ifndef MP-WEIXIN -->
  <canvas
    :id="canvasId"
    :canvas-id="canvasId"
    class="hours"
    :style="{ width: W + 'px', height: H + 'px' }"
  />
  <!-- #endif -->
</template>

<style scoped>
.hours {
  display: block;
  margin: 2px auto 0;
}
</style>
