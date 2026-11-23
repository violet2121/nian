<script setup lang="ts">
/**
 * 修为 / 心魔环形饼图。点击扇区切换下方 24 小时分布。
 */
import { getCurrentInstance, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { getChartCtx, releaseChartCtx, tapPoint } from '@/utils/canvas'

const props = defineProps<{
  goal: number
  demon: number
  selected: 'goal' | 'demon'
}>()

const emit = defineEmits<{ (e: 'select', kind: 'goal' | 'demon'): void }>()

const canvasId = `pie-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`
const instance = getCurrentInstance()
const SIZE = 148
const CX = SIZE / 2
const CY = SIZE / 2
const OUTER = 58
const INNER = 35

const GOLD = '#d9a441'
const CYAN = '#537363'

let rect = { left: 0, top: 0 }

function drawSlice(ctx: any, start: number, end: number, color: string, pop: number) {
  const r = OUTER + pop
  ctx.beginPath()
  ctx.arc(CX, CY, r, start, end)
  ctx.arc(CX, CY, INNER, end, start, true)
  ctx.closePath()
  ctx.setFillStyle(color)
  ctx.fill()
}

function draw() {
  getChartCtx(canvasId, instance?.proxy, SIZE, SIZE).then((ctx) => {
    if (ctx) paint(ctx)
  })
}

function paint(ctx: any) {
  const total = props.goal + props.demon
  ctx.clearRect(0, 0, SIZE, SIZE)

  if (!total) {
    ctx.setLineWidth(14)
    ctx.setStrokeStyle('rgba(158, 148, 132, 0.22)')
    ctx.beginPath()
    ctx.arc(CX, CY, (OUTER + INNER) / 2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setFontSize(11)
    ctx.setTextAlign('center')
    ctx.setFillStyle('rgba(150, 142, 130, 0.7)')
    ctx.fillText('暂无数据', CX, CY + 4)
    ctx.draw()
    return
  }

  const start = -Math.PI / 2
  const goalAngle = (props.goal / total) * Math.PI * 2
  const gap = total && props.goal && props.demon ? 0.04 : 0
  const isGoal = props.selected === 'goal'

  if (props.goal > 0) {
    drawSlice(ctx, start + gap / 2, start + goalAngle - gap / 2, isGoal ? GOLD : 'rgba(217,164,65,0.55)', isGoal ? 4 : 0)
  }
  if (props.demon > 0) {
    drawSlice(
      ctx,
      start + goalAngle + gap / 2,
      start + Math.PI * 2 - gap / 2,
      isGoal ? 'rgba(83,115,99,0.55)' : CYAN,
      isGoal ? 0 : 4
    )
  }

  // 中心文字
  ctx.setTextAlign('center')
  ctx.setFontSize(9.5)
  ctx.setFillStyle('rgba(150, 142, 130, 0.8)')
  ctx.fillText(isGoal ? '修为' : '心魔', CX, CY - 8)
  ctx.setFontSize(17)
  ctx.setFillStyle('#5d5142')
  ctx.fillText(String(isGoal ? props.goal : props.demon), CX, CY + 10)
  ctx.setFontSize(8.5)
  ctx.setFillStyle('rgba(150, 142, 130, 0.7)')
  ctx.fillText('次', CX, CY + 21)

  ctx.draw()
}

function onTap(e: any) {
  const p = tapPoint(e)
  if (!p) return
  const x = (p.relative ? p.x : p.x - rect.left) - CX
  const y = (p.relative ? p.y : p.y - rect.top) - CY
  const dist = Math.sqrt(x * x + y * y)
  if (dist < INNER - 4 || dist > OUTER + 10) return
  const total = props.goal + props.demon
  if (!total) return
  let a = Math.atan2(y, x) + Math.PI / 2
  while (a < 0) a += Math.PI * 2
  while (a >= Math.PI * 2) a -= Math.PI * 2
  const goalAngle = (props.goal / total) * Math.PI * 2
  emit('select', a < goalAngle ? 'goal' : 'demon')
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
  () => [props.goal, props.demon, props.selected],
  () => nextTick(draw)
)
</script>

<template>
  <!-- 小程序必须用 type="2d"（同层渲染），旧版 canvas 是原生组件，不跟页面滚动 -->
  <!-- #ifdef MP-WEIXIN -->
  <canvas
    :id="canvasId"
    type="2d"
    class="pie"
    :style="{ width: SIZE + 'px', height: SIZE + 'px' }"
    @touchend="onTap"
  />
  <!-- #endif -->
  <!-- #ifndef MP-WEIXIN -->
  <canvas
    :id="canvasId"
    :canvas-id="canvasId"
    class="pie"
    :style="{ width: SIZE + 'px', height: SIZE + 'px' }"
    @touchend="onTap"
  />
  <!-- #endif -->
</template>

<style scoped>
.pie {
  display: block;
  flex: 0 0 auto;
}
</style>
