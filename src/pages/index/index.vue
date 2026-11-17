<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCultivationStore } from '@/stores/cultivation'
import { useThemeStore } from '@/stores/theme'
import { skinOrder, skinMeta } from '@/theme/skins'
import type { SkinId } from '@/theme/types'

const cultivation = useCultivationStore()
const theme = useThemeStore()

onLoad(() => {
  cultivation.restore()
})

/* ---------------- 派生状态 ---------------- */
const realm = computed(() => cultivation.realm)
const progress = computed(() => cultivation.progress)
const percent = computed(() => cultivation.percent)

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

/* ---------------- 气泡条目 ---------------- */
interface BubbleItem {
  name: string
  delta: number
  x: number
  y: number
  fs: number
  r: number
  d: number
}

const minusItems: BubbleItem[] = [
  { name: '熬夜', delta: -1, x: 34, y: 26, fs: 13, r: -5, d: 0.2 },
  { name: '甜食', delta: -1, x: 70, y: 42, fs: 12.5, r: 4, d: 1.4 },
  { name: '赖床', delta: -1, x: 30, y: 60, fs: 13.5, r: -3, d: 2.3 },
  { name: '打游戏', delta: -1, x: 64, y: 77, fs: 11.5, r: 5, d: 0.9 }
]

const plusItems: BubbleItem[] = [
  { name: '读书', delta: 1, x: 50, y: 24, fs: 13, r: -4, d: 0.4 },
  { name: '健身', delta: 1, x: 24, y: 45, fs: 12.5, r: 3, d: 1.7 },
  { name: '背单词', delta: 1, x: 70, y: 47, fs: 12, r: -3, d: 2.6 },
  { name: '喝水', delta: 1, x: 33, y: 71, fs: 13.5, r: 4, d: 1.1 },
  { name: '早起', delta: 1, x: 66, y: 76, fs: 12.5, r: -2, d: 2 }
]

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

  const nextIndex = cultivation.progress.index
  if (nextIndex > prevIndex) {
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

/* ---------------- 弹窗 ---------------- */
const modalOpen = ref(false)
const modalDesc = ref('')
const TAB_TEXT: Record<string, string> = {
  goal: '「目标」正在温养中\n再等一念花开',
  data: '「数据」正在梳理你的修行轨迹\n稍后与你会面'
}
function openTab(key: string) {
  if (key === 'home') return
  modalDesc.value = TAB_TEXT[key] || '这里正在温养中\n敬请期待'
  modalOpen.value = true
}
function closeModal() {
  modalOpen.value = false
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

function itemStyle(it: BubbleItem) {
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
  <view class="page">
    <!-- 背景柔光 -->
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

      <!-- 皮肤切换面板 -->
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
        <text class="realm" :class="{ bump: bumping }">{{ realm.name }}</text>
        <text class="realm-sub">{{ realm.sub }}</text>
      </view>

      <view class="action-row">
        <!-- -1 侧 -->
        <view class="side">
          <text class="side-label is-minus">−1</text>
          <view class="orb orb-minus">
            <view
              v-for="it in minusItems"
              :key="it.name"
              class="item"
              :style="itemStyle(it)"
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
              {{ f.delta > 0 ? '+1' : '−1' }}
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

        <!-- +1 侧 -->
        <view class="side">
          <text class="side-label is-plus">+1</text>
          <view class="orb orb-plus">
            <view
              v-for="it in plusItems"
              :key="it.name"
              class="item"
              :style="itemStyle(it)"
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
              {{ f.delta > 0 ? '+1' : '−1' }}
            </view>
          </view>
        </view>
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
            <text class="pc-b">{{ progress.into }}</text> / {{ progress.need }} 念
          </text>
          <text class="pc-total">
            累计 <text class="pc-b">{{ cultivation.total }}</text> 念
          </text>
        </view>
      </view>

      <view class="hint">
        <view class="hint-dot" />
        <text>每一次 +1，都是与自己的一次和解</text>
      </view>
    </view>

    <!-- 底部 Tab -->
    <view class="tabs">
      <view class="tab active" @tap="openTab('home')">
        <svg viewBox="0 0 24 24">
          <path d="M4.5 10.4 12 4l7.5 6.4V19a1.4 1.4 0 0 1-1.4 1.4h-3.2v-5.1h-5.8v5.1H5.9A1.4 1.4 0 0 1 4.5 19z" />
        </svg>
        <text>首页</text>
        <view class="tab-dot" />
      </view>
      <view class="tab" @tap="openTab('goal')">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8.2" />
          <circle cx="12" cy="12" r="3.4" />
          <path d="M12 3.8V6M12 18v2.2M3.8 12H6M18 12h2.2" />
        </svg>
        <text>目标</text>
        <view class="tab-dot" />
      </view>
      <view class="tab" @tap="openTab('data')">
        <svg viewBox="0 0 24 24">
          <path d="M5 19.2V13M12 19.2V6.8M19 19.2v-8.4" />
          <path d="M3.6 19.2h16.8" opacity=".55" />
        </svg>
        <text>数据</text>
        <view class="tab-dot" />
      </view>
    </view>

    <!-- 弹窗 -->
    <view v-if="modalOpen" class="modal-layer" @tap="closeModal">
      <view class="modal" @tap.stop>
        <view class="modal-icon">
          <svg viewBox="0 0 24 24">
            <path d="M12 3.4c.5 3.6 1.3 4.7 4.9 5.2-3.6.5-4.4 1.6-4.9 5.2-.5-3.6-1.3-4.7-4.9-5.2 3.6-.5 4.4-1.6 4.9-5.2z" />
            <path d="M17.6 14.2c.3 1.9.8 2.5 2.7 2.8-1.9.3-2.4.9-2.7 2.8-.3-1.9-.8-2.5-2.7-2.8 1.9-.3 2.4-.9 2.7-2.8z" opacity=".75" />
          </svg>
        </view>
        <text class="modal-title">功能开发中</text>
        <text class="modal-desc">{{ modalDesc }}</text>
        <view class="modal-btn" @tap="closeModal">好 的</view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.page {
  position: relative;
  height: 100vh;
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

/* 背景柔光块 */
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
  padding: calc(var(--status-bar-height, 0px) + 22px) 20px 0;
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

/* 皮肤切换面板 */
.theme-pop {
  position: absolute;
  top: calc(var(--status-bar-height, 0px) + 62px);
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

/* 主舞台 */
.stage {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  padding: 4px 14px 6px;
  position: relative;
  z-index: 2;
}

.realm-block {
  text-align: center;
  position: relative;
}
.eyebrow {
  display: block;
  font-size: 11px;
  letter-spacing: 4px;
  color: var(--n-textFaint);
  margin-bottom: 6px;
  padding-left: 4px;
}
.realm {
  display: block;
  font-family: var(--n-fontDisplay);
  font-size: 46px;
  line-height: 1.16;
  font-weight: 600;
  letter-spacing: 3px;
  padding-left: 3px;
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
  margin-top: 10px;
  font-size: 12.5px;
  letter-spacing: 1.6px;
  color: var(--n-textFaint);
}

/* 左右气泡 */
.action-row {
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2px;
}
.side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.side-label {
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  font-variant-numeric: tabular-nums;
}
.side-label.is-minus {
  color: var(--n-secondaryDeep);
}
.side-label.is-plus {
  color: var(--n-accentDeep);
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
.orb-plus .item {
  color: var(--n-textOnAccent);
}
.orb-minus .item {
  color: var(--n-secondaryDeep);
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
  gap: 6px;
  color: var(--n-accentDeep);
}
.art-label {
  font-size: 12px;
  letter-spacing: 4px;
  padding-left: 4px;
  color: var(--n-textFaint);
}
.center-art svg {
  width: 72px;
  height: auto;
  display: block;
  margin-top: 4px;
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
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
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

/* 进度卡 */
.progress-card {
  width: 100%;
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
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: -8px;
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

/* 底部 Tab */
.tabs {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 16px);
  background: linear-gradient(180deg, rgba(251, 246, 236, 0) 0%, var(--n-surface) 55%);
  border-top: 1px solid var(--n-border);
  position: relative;
  z-index: 5;
}
.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 8px 16px;
  color: var(--n-textFaint);
  font-size: 10.5px;
  letter-spacing: 1.6px;
  transition: color 0.22s ease;
}
.tab svg {
  width: 22px;
  height: 22px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.tab.active {
  color: var(--n-accentDeep);
}
.tab-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--n-accent);
  opacity: 0;
  transform: scale(0.4);
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.tab.active .tab-dot {
  opacity: 1;
  transform: scale(1);
}

/* 弹窗 */
.modal-layer {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 32px;
  background: rgba(74, 60, 42, 0.26);
}
.modal {
  width: 100%;
  max-width: 280px;
  background: linear-gradient(180deg, var(--n-surface) 0%, var(--n-bg) 100%);
  border-radius: 30px;
  padding: 28px 24px 22px;
  text-align: center;
  box-shadow: 0 30px 60px -24px var(--n-shadow), 0 0 0 1px rgba(255, 255, 255, 0.9) inset;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.modal-icon {
  width: 62px;
  height: 62px;
  margin-bottom: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 55%, var(--n-secondary) 130%);
  box-shadow: 0 12px 24px -12px var(--n-shadow);
  color: var(--n-textOnAccent);
}
.modal-icon svg {
  width: 28px;
  height: 28px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.modal-title {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 2px;
  color: var(--n-text);
  margin-bottom: 9px;
}
.modal-desc {
  font-size: 12.5px;
  line-height: 1.8;
  letter-spacing: 0.8px;
  color: var(--n-textDim);
  white-space: pre-line;
  margin-bottom: 22px;
}
.modal-btn {
  width: 100%;
  height: 46px;
  border-radius: 16px;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 3px;
  line-height: 46px;
  text-align: center;
  box-shadow: 0 12px 22px -12px var(--n-shadow);
}
</style>
