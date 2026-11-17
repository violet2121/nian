<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useThemeStore } from '@/stores/theme'
import { skinOrder, skinMeta } from '@/theme/skins'
import { templatesOf } from '@/logic/goals'
import type { SkinId } from '@/theme/types'

const emit = defineEmits<{ (e: 'open-goals'): void }>()

const cultivation = useCultivationStore()
const goals = useGoalsStore()
const theme = useThemeStore()

/* ---------------- 派生状态 ---------------- */
const progress = computed(() => cultivation.progress)
const percent = computed(() => progress.value.percent)

const realmSub = computed(() => {
  const p = progress.value
  if (p.isMax) return '已至化境 · 一念通明'
  return `距「${p.nextName}」还需 ${(p.span || 0) - p.into} 念`
})

/* ---------------- 首页气泡：取用户数据前 3 项 ---------------- */
const POS_HABIT = [
  { x: 40, y: 28, fs: 15, r: -5, d: 0.2 },
  { x: 68, y: 51, fs: 13.5, r: 4, d: 1.4 },
  { x: 36, y: 73, fs: 15, r: -3, d: 2.3 }
]
const POS_GOAL = [
  { x: 52, y: 26, fs: 15, r: -4, d: 0.4 },
  { x: 26, y: 50, fs: 13.5, r: 3, d: 1.7 },
  { x: 66, y: 73, fs: 14.5, r: -2, d: 1.1 }
]

interface Bubble {
  key: string
  name: string
  delta: number
  sample: boolean
  x: number
  y: number
  fs: number
  r: number
  d: number
}

function buildBubbles(
  items: { id: string; name: string; sample?: boolean }[],
  pos: typeof POS_HABIT,
  delta: number
): Bubble[] {
  return items.slice(0, 3).map((it, i) => ({
    key: it.id,
    name: it.name,
    delta,
    sample: !!it.sample,
    ...pos[i]
  }))
}

const habitBubbles = computed<Bubble[]>(() => {
  const mine = goals.topHabits
  if (mine.length) return buildBubbles(mine, POS_HABIT, -1)
  return buildBubbles(
    templatesOf('habit').slice(0, 3).map((t) => ({ id: 's-' + t.name, name: t.name, sample: true })),
    POS_HABIT,
    -1
  )
})

const goalBubbles = computed<Bubble[]>(() => {
  const mine = goals.topGoals
  if (mine.length) return buildBubbles(mine, POS_GOAL, 1)
  return buildBubbles(
    templatesOf('goal').slice(0, 3).map((t) => ({ id: 's-' + t.name, name: t.name, sample: true })),
    POS_GOAL,
    1
  )
})

const usingSample = computed(() => !goals.topHabits.length || !goals.topGoals.length)

/* ---------------- 动效状态 ---------------- */
const bumping = ref(false)
const draining = ref(false)
const shaking = ref(false)

interface Float {
  id: number
  delta: number
  left: number
}
const minusFloats = ref<Float[]>([])
const plusFloats = ref<Float[]>([])
let floatId = 0

/* ---------------- 交互 ---------------- */
function act(delta: number, side: 'plus' | 'minus') {
  const prevIndex = cultivation.progress.index

  if (delta < 0 && cultivation.total <= 0) {
    shaking.value = true
    setTimeout(() => (shaking.value = false), 400)
    return
  }

  const ok = cultivation.applyDelta(delta)
  if (!ok) return

  if (cultivation.progress.index > prevIndex) {
    bumping.value = true
    setTimeout(() => (bumping.value = false), 720)
  }
  if (delta < 0) {
    draining.value = true
    setTimeout(() => (draining.value = false), 620)
  }

  const f: Float = { id: ++floatId, delta, left: Math.round(Math.random() * 26 - 13) }
  if (side === 'plus') plusFloats.value.push(f)
  else minusFloats.value.push(f)
  setTimeout(() => {
    if (side === 'plus') plusFloats.value = plusFloats.value.filter((x) => x.id !== f.id)
    else minusFloats.value = minusFloats.value.filter((x) => x.id !== f.id)
  }, 950)
}

/* ---------------- 皮肤切换 ---------------- */
const themeOpen = ref(false)
function toggleTheme() {
  themeOpen.value = !themeOpen.value
}
function pickSkin(id: SkinId) {
  theme.setSkin(id)
  themeOpen.value = false
}

function bubbleStyle(it: Bubble) {
  return {
    left: it.x + '%',
    top: it.y + '%',
    fontSize: it.fs + 'px',
    transform: 'translate(-50%,-50%) rotate(' + it.r + 'deg)',
    animationDelay: it.d + 's'
  }
}
</script>

<template>
  <view class="pane">
    <view class="blob b1" />
    <view class="blob b2" />

    <!-- 顶栏 -->
    <view class="topbar">
      <view class="brand">
        <view class="brand-dot" />
        <text class="brand-name">一念之间</text>
      </view>
      <view class="top-right">
        <view class="streak">
          <text>连续修行</text>
          <text class="streak-num">{{ cultivation.streak }}</text>
          <text>天</text>
        </view>
        <view class="theme-btn" @tap="toggleTheme">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.4-.3-.3-.5-.8-.5-1.3 0-1.1.9-2 2-2H17a5 5 0 0 0 5-5c0-3.5-3-6.3-6.8-6.3z" />
            <circle cx="7.5" cy="12" r="1.2" />
            <circle cx="10.5" cy="7.5" r="1.2" />
            <circle cx="15" cy="8.5" r="1.2" />
          </svg>
        </view>
      </view>

      <view v-if="themeOpen" class="theme-pop">
        <view
          v-for="id in skinOrder"
          :key="id"
          class="theme-opt"
          :class="{ active: theme.skin === id }"
          @tap="pickSkin(id)"
        >
          <view class="swatch" :style="{ background: skinMeta[id].swatch }" />
          <text class="opt-label">{{ skinMeta[id].label }}</text>
          <text v-if="theme.skin === id" class="opt-check">✓</text>
        </view>
      </view>
    </view>

    <!-- 主舞台 -->
    <view class="stage">
      <view class="realm-block">
        <text class="eyebrow">当 前 境 界</text>
        <text class="realm" :class="{ bump: bumping }">{{ progress.name }}</text>
        <text class="realm-sub">{{ realmSub }}</text>
      </view>

      <view class="action-row">
        <!-- 坏习惯 · 扣分 -->
        <view class="side">
          <text class="side-label is-minus">−1</text>
          <view class="orb orb-minus">
            <view
              v-for="it in habitBubbles"
              :key="it.key"
              class="item"
              :class="{ sample: it.sample }"
              :style="bubbleStyle(it)"
              @tap="act(it.delta, 'minus')"
            >
              {{ it.name }}
            </view>
            <view
              v-for="f in minusFloats"
              :key="f.id"
              class="float down"
              :style="{ left: 'calc(50% + ' + f.left + 'px)' }"
            >
              −1
            </view>
          </view>
        </view>

        <!-- 中间插画 -->
        <view class="center-art">
          <text class="art-label">修 为</text>
          <svg viewBox="0 0 90 130" role="img" aria-label="太极起势插画">
            <g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="40" cy="62" r="38" stroke-width="1.4" stroke-dasharray="2 9" opacity=".45" />
              <circle cx="38" cy="23" r="9.2" />
              <path d="M31 14.4c1.8-4.6 5.6-5.2 8-2.4" opacity=".85" />
              <path d="M38 32.2v5" />
              <path d="M38 37.2c1.3 9.8 1.1 19-.4 28.8" />
              <path d="M35 42.6c-7.4.8-11.8 4.4-11.8 9.4 0 2.2 1.2 4 3 5.2" />
              <path d="M25.4 58.4c1.4.6 2.8.4 4-.4" opacity=".8" />
              <path d="M40.6 43.6c4.6 2 8.4 5 11.6 9.2" />
              <path d="M52.2 52.8c3-2 5.8-3.6 8.4-5" />
              <g transform="rotate(-10 68 48)">
                <rect x="59.8" y="43.6" width="10.6" height="8.8" rx="3" />
                <path d="M70.4 45.4l5.4-1.2M70.4 48l6 .4M70 50.6l5.2 1.6" opacity=".85" />
                <path d="M60.4 52.4c-1.6.8-3 .6-4-.2" opacity=".8" />
              </g>
              <path d="M37.6 66c-3.8 13.4-7.8 26.8-10.8 41.2" />
              <path d="M37.6 66c7.2 12 11.6 23.8 15.8 39.2" />
              <path d="M26.8 107.2l-6 2" />
              <path d="M53.4 105.2l6.6 3.4" />
            </g>
            <g fill="currentColor">
              <circle cx="82.4" cy="35.6" r="1.8" opacity=".85" />
              <circle cx="84.6" cy="46.6" r="1.2" opacity=".7" />
              <circle cx="74.4" cy="31" r="1.1" opacity=".6" />
            </g>
          </svg>
        </view>

        <!-- 目标 · 加分 -->
        <view class="side">
          <text class="side-label is-plus">+1</text>
          <view class="orb orb-plus">
            <view
              v-for="it in goalBubbles"
              :key="it.key"
              class="item"
              :class="{ sample: it.sample }"
              :style="bubbleStyle(it)"
              @tap="act(it.delta, 'plus')"
            >
              {{ it.name }}
            </view>
            <view
              v-for="f in plusFloats"
              :key="f.id"
              class="float up"
              :style="{ left: 'calc(50% + ' + f.left + 'px)' }"
            >
              +1
            </view>
          </view>
        </view>
      </view>

      <view v-if="usingSample" class="sample-tip" @tap="emit('open-goals')">
        <text class="sample-tip-text">当前为示例 · 点此添加你自己的目标</text>
        <text class="sample-tip-arrow">›</text>
      </view>

      <!-- 进度卡 -->
      <view class="progress-card">
        <view class="pc-head">
          <text class="pc-title">境界进度</text>
          <text class="pc-pct">{{ Math.round(percent) }}%</text>
        </view>
        <view class="track" :class="{ shake: shaking }">
          <view class="fill" :class="{ drain: draining }" :style="{ width: percent + '%' }" />
        </view>
        <view class="pc-foot">
          <text class="pc-into">
            <text class="pc-b">{{ progress.into }}</text>
            <text> / {{ progress.span ?? 0 }} 念</text>
          </text>
          <text class="pc-total">
            <text>累计 </text>
            <text class="pc-b">{{ cultivation.total }}</text>
            <text> 念</text>
          </text>
        </view>
      </view>

      <view class="hint">
        <view class="hint-dot" />
        <text>每一次 +1，都是与自己的一次和解</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.pane {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: var(--n-fontFamily);
  color: var(--n-text);
  background:
    radial-gradient(420px 320px at 50% 8%, var(--n-accentHair) 0%, transparent 70%),
    radial-gradient(340px 300px at 92% 96%, var(--n-secondaryDim) 0%, transparent 72%),
    linear-gradient(180deg, var(--n-bg) 0%, var(--n-surface) 55%, var(--n-bg) 100%);
  -webkit-font-smoothing: antialiased;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(38px);
  opacity: 0.55;
  pointer-events: none;
}
.b1 {
  width: 190px;
  height: 190px;
  left: -70px;
  top: 120px;
  background: radial-gradient(circle, var(--n-accentDim), transparent 70%);
  animation: drift1 16s ease-in-out infinite;
}
.b2 {
  width: 210px;
  height: 210px;
  right: -90px;
  bottom: 120px;
  background: radial-gradient(circle, var(--n-secondaryDim), transparent 70%);
  animation: drift2 19s ease-in-out infinite;
}
@keyframes drift1 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(16px, -24px) scale(1.08); }
}
@keyframes drift2 {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-18px, 18px) scale(1.06); }
}

/* 顶栏 */
.topbar {
  flex: 0 0 auto;
  position: relative;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(var(--status-bar-height, 0px) + 20px) 20px 0;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: var(--n-text);
}
.brand-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(150deg, var(--n-accentSoft), var(--n-accentDeep));
  box-shadow: 0 0 0 4px var(--n-accentDim), 0 0 14px var(--n-accentHair);
}
.top-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.streak {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--n-border);
  box-shadow: 0 6px 16px -10px var(--n-shadow);
  font-size: 12px;
  color: var(--n-textDim);
  letter-spacing: 0.6px;
}
.streak-num {
  color: var(--n-accentDeep);
  font-weight: 600;
}
.theme-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--n-border);
  box-shadow: 0 6px 16px -10px var(--n-shadow);
  color: var(--n-accentDeep);
}
.theme-btn svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.theme-pop {
  position: absolute;
  top: calc(var(--status-bar-height, 0px) + 60px);
  right: 20px;
  z-index: 40;
  min-width: 132px;
  padding: 6px;
  border-radius: 16px;
  background: var(--n-surface);
  border: 1px solid var(--n-border);
  box-shadow: 0 18px 40px -20px var(--n-shadow);
}
.theme-opt {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 11px;
  color: var(--n-textDim);
}
.theme-opt.active {
  background: var(--n-accentDim);
  color: var(--n-text);
}
.swatch {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.5);
}
.opt-label {
  flex: 1;
  font-size: 13px;
  letter-spacing: 1px;
}
.opt-check {
  font-size: 12px;
  color: var(--n-accentDeep);
}

/* 主舞台：整体上移 */
.stage {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 20px;
  padding: 14px 14px 6px;
  overflow-y: auto;
  position: relative;
  z-index: 2;
}

.realm-block {
  text-align: center;
  position: relative;
  flex: 0 0 auto;
}
.eyebrow {
  display: block;
  font-size: 11px;
  letter-spacing: 4px;
  color: var(--n-textFaint);
  margin-bottom: 4px;
  padding-left: 4px;
}
.realm {
  display: block;
  font-family: var(--n-fontDisplay);
  font-size: 44px;
  line-height: 1.14;
  font-weight: 600;
  letter-spacing: 2px;
  padding-left: 2px;
  background: linear-gradient(170deg, var(--n-text) 12%, var(--n-accentDeep) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.realm.bump {
  animation: bump 0.7s cubic-bezier(0.3, 0.9, 0.3, 1);
}
@keyframes bump {
  0% { transform: scale(1); }
  35% { transform: scale(1.12); }
  70% { transform: scale(0.98); }
  100% { transform: scale(1); }
}
.realm-sub {
  display: block;
  margin-top: 8px;
  font-size: 12px;
  letter-spacing: 1.2px;
  color: var(--n-textFaint);
}

/* 左右气泡 */
.action-row {
  width: 100%;
  flex: 0 0 auto;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2px;
}
.side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
/* 大号 +1 / −1 */
.side-label {
  font-size: 30px;
  line-height: 1;
  font-weight: 800;
  letter-spacing: -1px;
  font-variant-numeric: tabular-nums;
}
.side-label.is-minus {
  color: var(--n-secondaryDeep);
  text-shadow: 0 2px 10px var(--n-secondaryDim);
}
.side-label.is-plus {
  color: var(--n-accentDeep);
  text-shadow: 0 2px 12px var(--n-accentDim);
}
.orb {
  position: relative;
  width: 132px;
  height: 132px;
  border-radius: 50%;
}
.orb-plus {
  background:
    radial-gradient(120% 90% at 32% 16%, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0) 58%),
    linear-gradient(155deg, var(--n-accentSoft) 0%, var(--n-accent) 52%, var(--n-accentDeep) 100%);
  box-shadow: 0 22px 38px -18px var(--n-shadow), 0 8px 18px -10px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.45);
}
.orb-minus {
  background:
    radial-gradient(120% 90% at 32% 16%, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 60%),
    linear-gradient(155deg, var(--n-surface) 0%, var(--n-secondary) 70%, var(--n-secondaryDeep) 160%);
  box-shadow: 0 20px 34px -18px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.7);
}

.item {
  position: absolute;
  padding: 4px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.44);
  box-shadow: 0 5px 12px -7px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  line-height: 1.2;
  letter-spacing: 0.3px;
  white-space: nowrap;
  animation: bob 5.4s ease-in-out infinite;
  transition: background 0.2s ease, box-shadow 0.2s ease;
}
.item.sample {
  opacity: 0.62;
  border: 1px dashed rgba(255, 255, 255, 0.85);
}
.orb-plus .item {
  color: var(--n-textOnAccent);
  font-weight: 600;
}
.orb-minus .item {
  color: var(--n-secondaryDeep);
  font-weight: 600;
}
.item:active {
  background: rgba(255, 255, 255, 0.8);
}
@keyframes bob {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -3px; }
}

/* 中间插画 */
.center-art {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: var(--n-accentDeep);
}
.art-label {
  font-size: 12px;
  letter-spacing: 4px;
  padding-left: 4px;
  color: var(--n-textFaint);
}
.center-art svg {
  width: 68px;
  height: auto;
  display: block;
  margin-top: 2px;
  animation: artFloat 7s ease-in-out infinite;
}
@keyframes artFloat {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -4px; }
}

/* 浮动 +1/-1 */
.float {
  position: absolute;
  top: 50%;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.5px;
  white-space: nowrap;
  pointer-events: none;
  transform: translate(-50%, 0);
}
.float.up {
  color: var(--n-accentDeep);
  text-shadow: 0 0 10px var(--n-accentHair);
  animation: floatUp 0.95s cubic-bezier(0.22, 0.72, 0.3, 1) forwards;
}
.float.down {
  color: var(--n-dangerDim);
  animation: floatDown 0.95s cubic-bezier(0.22, 0.72, 0.3, 1) forwards;
}
@keyframes floatUp {
  0% { opacity: 0; transform: translate(-50%, -6px) scale(0.62); }
  22% { opacity: 1; transform: translate(-50%, -20px) scale(1.02); }
  100% { opacity: 0; transform: translate(-50%, -86px) scale(1.06); }
}
@keyframes floatDown {
  0% { opacity: 0; transform: translate(-50%, -2px) scale(0.62); }
  22% { opacity: 1; transform: translate(-50%, 14px) scale(1.02); }
  100% { opacity: 0; transform: translate(-50%, 78px) scale(1.04); }
}

/* 示例提示 */
.sample-tip {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: -6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px dashed var(--n-border);
}
.sample-tip-text {
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}
.sample-tip-arrow {
  font-size: 13px;
  color: var(--n-accentDeep);
}

/* 进度卡 */
.progress-card {
  width: 100%;
  flex: 0 0 auto;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  border-radius: var(--n-radius);
  padding: 16px 20px 14px;
  box-shadow: 0 18px 40px -26px var(--n-shadow);
}
.pc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}
.pc-title {
  font-size: 12px;
  letter-spacing: 2px;
  color: var(--n-textFaint);
}
.pc-pct {
  font-size: 13px;
  font-weight: 600;
  color: var(--n-accentDeep);
  font-variant-numeric: tabular-nums;
}
.track {
  position: relative;
  height: 14px;
  border-radius: 999px;
  background: var(--n-track);
  box-shadow: 0 2px 6px -2px var(--n-shadow) inset;
  overflow: hidden;
}
.track.shake {
  animation: shake 0.38s ease;
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-4px); }
  45% { transform: translateX(4px); }
  70% { transform: translateX(-2px); }
}
.fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--n-accentSoft) 0%, var(--n-accent) 45%, var(--n-accentDeep) 100%);
  box-shadow: 0 0 12px var(--n-accentHair);
  transform-origin: left center;
  transition: width 0.62s cubic-bezier(0.22, 0.9, 0.24, 1), background 0.4s ease;
}
.fill.drain {
  background: linear-gradient(90deg, var(--n-danger), var(--n-dangerDim));
}
.pc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 11.5px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
  font-variant-numeric: tabular-nums;
}
.pc-b {
  color: var(--n-textDim);
  font-weight: 600;
}

.hint {
  flex: 0 0 auto;
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 6px;
  font-size: 11.5px;
  letter-spacing: 1.4px;
  color: var(--n-textFaint);
}
.hint-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: linear-gradient(150deg, var(--n-accent), var(--n-secondary));
  opacity: 0.9;
}
</style>
