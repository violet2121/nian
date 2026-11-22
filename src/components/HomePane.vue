<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { useQuotesStore } from '@/stores/quotes'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { skinOrder, skinMeta } from '@/theme/skins'
import { colorOf as quoteColor } from '@/logic/quotes'
import type { SkinId } from '@/theme/types'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'open-goals'): void }>()

const cultivation = useCultivationStore()
const goals = useGoalsStore()
const history = useHistoryStore()
const quotes = useQuotesStore()
const settings = useSettingsStore()
const theme = useThemeStore()

quotes.restore()

/* ---------------- 心法轮播 ---------------- */
const quoteIdx = ref(0)
/** 首页只取列表前 N 条参与轮播（条数在「心法」页设置） */
const quoteList = computed(() => quotes.items.slice(0, quotes.homeLimit))
const currentQuote = computed(() => {
  const list = quoteList.value
  if (!list.length) return null
  return list[quoteIdx.value % list.length]
})
let quoteTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  // 上下滚动播放：每 5.2 秒换下一条
  quoteTimer = setInterval(() => {
    if (quoteList.value.length > 1) quoteIdx.value = (quoteIdx.value + 1) % quoteList.value.length
  }, 5200)
})
onUnmounted(() => {
  if (quoteTimer) clearInterval(quoteTimer)
})

/* ---------------- 派生状态 ---------------- */
const progress = computed(() => cultivation.progress)
const percent = computed(() => progress.value.percent)

const realmSub = computed(() => {
  // 修为为负：进入心魔阶段，进度按魔气值与「进阶设置」里的魔修门槛计算
  if (cultivation.viewTotal < 0) {
    const magic = cultivation.viewMagic
    const next = settings.demons.find((d) => d.threshold > magic)
    if (!next) return '魔焰滔天 · 已至魔境之巅'
    return `距「${next.name}」还需 ${next.threshold - magic} 魔气`
  }
  const p = progress.value
  if (p.isMax) return '已至化境 · 一念通明'
  return `距「${p.nextName}」还需 ${(p.span || 0) - p.into} 念`
})

/** 入魔后标题显示具体魔修阶段（魔气入侵 / 入魔 / 化魔 / 魔王） */
const realmTitle = computed(() =>
  cultivation.viewTotal < 0 ? cultivation.demonName || '入魔' : progress.value.name
)

/* ---------------- 首页气泡：取用户数据前 N 项 ---------------- */
/** 气泡贴着圆环内侧顺时针排布（角度：0=右，90=下）
 *  心魔：自左下角顺时针绕到右上方；目标：整体旋转 180°，两端点形成回旋对称 */
const ARC_RADIUS = 40 // 气泡中心距圆心的半径，占圆直径的百分比
const ARC_DELAY = [0.2, 1.4, 2.3, 0.6, 1.8]

/** 按数量均分弧线；4 个以上改为整圈，避免按钮互相挤压或超出屏幕
 *  4 个时故意用不均匀的间隔（70/85/95/110），避免十字对称的死板感 */
function arcAngles(count: number, begin: number): number[] {
  if (count === 4) {
    // 4 个点的间隔依次为 70° / 85° / 95° / 110°（合计 360°）
    const steps = [70, 85, 95]
    const out = [begin]
    for (const step of steps) out.push(out[out.length - 1] + step)
    return out
  }
  if (count >= 5) {
    return Array.from({ length: count }, (_, i) => begin + (360 * i) / count)
  }
  const span = 150
  if (count <= 1) return [begin + span / 2]
  return Array.from({ length: count }, (_, i) => begin + (span * i) / (count - 1))
}

interface Bubble {
  key: string
  name: string
  delta: number
  sample: boolean
  triple: boolean
  /** 名称超过 3 字时改为滚动展示 */
  scroll: boolean
  angle: number
  d: number
}

function buildBubbles(
  items: { id: string; name: string; sample?: boolean }[],
  begin: number,
  delta: number
): Bubble[] {
  const angles = arcAngles(items.length, begin)
  return items.map((it, i) => ({
    key: it.id,
    // 超过 3 个字时固定按钮宽度，内部横向滚动
    name: it.name,
    delta,
    sample: !!it.sample,
    triple: it.name.length === 3,
    scroll: it.name.length > 3,
    angle: angles[i],
    d: ARC_DELAY[i % ARC_DELAY.length]
  }))
}

const habitBubbles = computed<Bubble[]>(() =>
  // 演示模式下 goals.habits 会自动切到演示数据
  buildBubbles(goals.habits.slice(0, settings.habitCount), 140, -1)
)

const goalBubbles = computed<Bubble[]>(() =>
  buildBubbles(goals.goals.slice(0, settings.goalCount), 320, 1)
)

/** 目标与心魔都为空时，引导用户去创建（演示模式除外） */
const guideVisible = computed(
  () =>
    !settings.demo &&
    !goals.goals.length &&
    !goals.habits.length &&
    !settings.guideDismissed
)

function startGuide() {
  settings.dismissGuide()
  emit('open-goals')
}

function dismissGuide() {
  settings.dismissGuide()
}

/* ---------------- 动效状态 ---------------- */
const bumping = ref(false)
const draining = ref(false)
const shaking = ref(false)

interface Float {
  id: number
  delta: number
  /** 飘字内容：目标为「名称+1」，心魔为 −1 */
  label: string
  left: number
}
const minusFloats = ref<Float[]>([])
const plusFloats = ref<Float[]>([])
let floatId = 0

/* ---------------- 交互 ---------------- */
/** 记录对应目标 / 心魔的累计分数（示例数据不计入） */
function trackScore(id?: string) {
  if (!id) return
  if (id.startsWith('s-')) return
  const res = goals.bumpScore(id)
  // 演示模式的修改只落在演示数据上，不写入真实修炼轨迹
  if (res && !settings.demo) history.add({ type: res.type, name: res.name, count: res.score })
}

function act(delta: number, side: 'plus' | 'minus', id?: string, label?: string) {
  const prevIndex = cultivation.progress.index

  // 修为见底时仍允许扣分：不再拦，由 applyDelta 转入魔气（入魔）
  const ok = cultivation.applyDelta(delta)
  if (!ok) return
  trackScore(id)

  if (cultivation.progress.index > prevIndex) {
    bumping.value = true
    setTimeout(() => (bumping.value = false), 720)
  }
  if (delta < 0) {
    draining.value = true
    setTimeout(() => (draining.value = false), 620)
  }

  const f: Float = {
    id: ++floatId,
    delta,
    label: label || (delta > 0 ? '+1' : '−1'),
    left: Math.round(Math.random() * 26 - 13)
  }
  if (side === 'plus') plusFloats.value.push(f)
  else minusFloats.value.push(f)
  setTimeout(() => {
    if (side === 'plus') plusFloats.value = plusFloats.value.filter((x) => x.id !== f.id)
    else minusFloats.value = minusFloats.value.filter((x) => x.id !== f.id)
  }, 950)
}

/** 目标侧：点圆圈任意空白处即给「内功」+1；心魔侧只有一个按钮时整圆可点 */
function onOrbTap(side: 'minus' | 'plus') {
  if (side === 'plus') {
    act(1, 'plus', goals.inner.id, goals.inner.name + '+1')
    return
  }
  // 心魔侧空白处：默认记在系统心魔「心魔」上，−1
  act(-1, 'minus', goals.demon.id, '-1')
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
  const rad = (it.angle * Math.PI) / 180
  return {
    left: 50 + Math.cos(rad) * ARC_RADIUS + '%',
    top: 50 + Math.sin(rad) * ARC_RADIUS + '%',
    transform: 'translate(-50%,-50%)',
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
        <text class="brand-name">一念习惯</text>
      </view>
      <view class="top-right">
        <!-- <view class="streak">
          <text>连续修行</text>
          <text class="streak-num">{{ cultivation.viewStreak }}</text>
          <text>天</text>
        </view> -->
        <view class="theme-btn" @tap="toggleTheme">
          <AppIcon name="palette" :size="20" :color="theme.tokens.accentDeep" />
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
        <text class="realm" :class="{ bump: bumping }">{{ realmTitle }}</text>
        <text class="realm-sub">{{ realmSub }}</text>
      </view>

      <view class="action-row">
        <!-- 心魔 · 扣分 -->
        <view class="side">
          <view
            class="orb orb-minus"
            :class="{ 'is-many': habitBubbles.length >= 4 }"
            @tap="onOrbTap('minus')"
          >
            <text class="orb-core is-minus">−1</text>
            <view
              v-for="it in habitBubbles"
              :key="it.key"
              class="item"
              :class="{ sample: it.sample, 'is-triple': it.triple, 'has-marquee': it.scroll }"
              :style="bubbleStyle(it)"
              @tap.stop="act(it.delta, 'minus', it.key)"
            >
              <view v-if="it.scroll" class="marquee">
                <text class="marquee-text">{{ it.name }}</text>
                <text class="marquee-text">{{ it.name }}</text>
              </view>
              <text v-else>{{ it.name }}</text>
            </view>
            <view
              v-for="f in minusFloats"
              :key="f.id"
              class="float down"
              :style="{ left: 'calc(50% + ' + f.left + 'px)' }"
            >
              {{ f.label }}
            </view>
          </view>
        </view>

        <!-- 中间插画：点击直达目标管理 -->
        <view class="center-art" @tap="emit('open-goals')">
          <!-- <text class="art-label">心 法</text> -->
          <view class="art-svg">
            <AppIcon name="taiji" :w="68" :h="98" tone="accentDeep" />
          </view>
          <text class="art-label">目标设置</text>
        </view>

        <!-- 目标 · 加分 -->
        <view class="side">
          <view
            class="orb orb-plus"
            :class="{ 'is-many': goalBubbles.length >= 4 }"
            @tap="onOrbTap('plus')"
          >
            <text class="orb-core is-plus">+1</text>
            <view
              v-for="it in goalBubbles"
              :key="it.key"
              class="item"
              :class="{ sample: it.sample, 'is-triple': it.triple, 'has-marquee': it.scroll }"
              :style="bubbleStyle(it)"
              @tap.stop="act(it.delta, 'plus', it.key, it.name.slice(0, 3) + '+1')"
            >
              <view v-if="it.scroll" class="marquee">
                <text class="marquee-text">{{ it.name }}</text>
                <text class="marquee-text">{{ it.name }}</text>
              </view>
              <text v-else>{{ it.name }}</text>
            </view>
            <view
              v-for="f in plusFloats"
              :key="f.id"
              class="float up"
              :style="{ left: 'calc(50% + ' + f.left + 'px)' }"
            >
              {{ f.label }}
            </view>
          </view>
        </view>
      </view>

      <view v-if="guideVisible" class="guide">
        <view class="guide-hand">
          <AppIcon name="hand-point" :size="42" tone="accentDeep" />
        </view>
        <view class="guide-bubble">
          <text class="guide-text">快来设置目标吧！</text>
          <view class="guide-actions">
            <view class="guide-btn is-primary" @tap="startGuide">好的</view>
            <view class="guide-btn" @tap="dismissGuide">不用了</view>
          </view>
        </view>
      </view>

      <!-- 心法轮播：内容来自「百宝箱 · 心法」，超过两行省略 -->
      <view class="inner-line">
        <text class="inner-tag">心法</text>
        <view class="mantra-slot">
          <text
            v-if="currentQuote"
            :key="currentQuote.id"
            class="inner-mantra quote-in"
          >{{ currentQuote.text }}</text>
          <text v-else class="inner-mantra">去「百宝箱 · 心法」写下第一句提醒</text>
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
            <text class="pc-b">{{ progress.into }}</text>
            <text> / {{ progress.span ?? 0 }} 念</text>
          </text>
          <text class="pc-total">
            <text>累计 </text>
            <text class="pc-b">{{ cultivation.viewTotal }}</text>
            <text> 念</text>
          </text>
        </view>
      </view>

      <view class="hint">
        <view class="hint-dot" />
        <view class="hint-texts">
          <text>每一次 +1，都是与自己的一次和解</text>
          <text v-if="cultivation.viewLastAt" class="hint-time">
            上次修行 {{ cultivation.viewLastAt }}
          </text>
        </view>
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
/* 小程序右上角被微信胶囊占用，按钮整体左移避让 */
/* #ifdef MP-WEIXIN */
.top-right {
  padding-right: 96px;
}
/* #endif */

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
  gap: 16px;
  padding: 12px 14px 8px;
  overflow-y: auto;
  position: relative;
  z-index: 2;
}

.realm-block {
  text-align: center;
  position: relative;
  flex: 0 0 auto;
  /* 与底部自动外边距对称，使整块内容在剩余空间内垂直居中 */
  margin-top: auto;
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

/* 左右气泡：上下间距按屏幕高度百分比，长屏短屏比例一致 */
.action-row {
  width: 100%;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2px;
  padding: 3vh 0 2.4vh;
}
.side {
  display: flex;
  flex-direction: column;
  align-items: center;
}
/* 圆心的 +1 / −1 */
.orb-core {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 3;
  transform: translate(-50%, -50%);
  font-size: clamp(30px, 9.6vw, 36px);
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.orb-core.is-minus {
  color: var(--n-secondaryDeep);
  text-shadow: 0 2px 10px var(--n-secondaryDim);
}
.orb-core.is-plus {
  color: var(--n-textOnAccent);
  text-shadow: 0 2px 12px rgba(255, 255, 255, 0.55);
}
.orb {
  position: relative;
  width: min(140px, 36vw);
  height: min(140px, 36vw);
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
  z-index: 2;
  /* 统一尺寸：高度取两字、宽度取三字，长名在内部滚动 */
  width: 56px;
  height: 28px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.44);
  box-shadow: 0 5px 12px -7px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  font-size: 14.5px;
  line-height: 1;
  letter-spacing: 0.3px;
  text-align: center;
  white-space: nowrap;
  animation: bob 5.4s ease-in-out infinite;
  transition: background 0.2s ease, box-shadow 0.2s ease;
}
/* 3 个字：略缩字号，尺寸不变 */
.item.is-triple {
  font-size: 13px;
}
/* 名称超过 3 字：固定宽度，内部横向滚动显示全名 */
.orb .item.has-marquee {
  padding: 0 7px;
  justify-content: flex-start;
  font-size: 13px;
  text-align: left;
}
.orb .marquee {
  display: flex;
  width: max-content;
  animation: marquee 7s linear infinite;
}
.marquee-text {
  flex: 0 0 auto;
  padding-right: 18px;
  white-space: nowrap;
}
@keyframes marquee {
  0%,
  12% {
    transform: translateX(0);
  }
  82%,
  100% {
    transform: translateX(-50%);
  }
}
/* 4~5 个按钮时整体收紧 */
/* 4~5 个按钮时只缩字号，尺寸保持一致 */
.orb.is-many .item {
  font-size: 13px;
}
.orb.is-many .item.is-triple {
  font-size: 12px;
}
.item.sample {
  opacity: 0.62;
  border: 1px dashed rgba(255, 255, 255, 0.85);
}
/* 目标侧：加深文字、提亮气泡，提高对比度；整体略透；按钮略大于心魔侧 */
.orb-plus .item {
  font-size: 15.5px;
  opacity: 0.8;
  /* color: var(--n-text); */
  color: #b37e33de;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.84);
  box-shadow: 0 6px 14px -8px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.9);
}
.orb-plus .item.is-triple {
  font-size: 14px;
}
.orb-plus.is-many .item {
  font-size: 14px;
}
.orb-plus.is-many .item.is-triple {
  font-size: 13px;
}
/* 心魔侧：文字更浅、气泡更透，弱化视觉 */
.orb-minus .item {
  color: var(--n-textFaint);
  font-weight: 500;
  background: rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 10px -9px var(--n-shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.32);
}
.item:active {
  background: rgba(255, 255, 255, 0.8);
}
.orb-minus .item:active {
  background: rgba(255, 255, 255, 0.55);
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
.center-art:active {
  opacity: 0.68;
}
.art-label {
  font-size: 12px;
  letter-spacing: 4px;
  padding-left: 4px;
  color: var(--n-textFaint);
}
.art-svg {
  margin-top: 2px;
  animation: artFloat 7s ease-in-out infinite;
}
/* 插画下方引导：提示这里可以进入目标设置 */
.art-hint {
  margin-top: 2px;
  font-size: 10px;
  letter-spacing: 1.4px;
  padding-left: 1.4px;
  color: var(--n-textFaint);
  opacity: 0.85;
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
  font-size: 15px;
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
/* 首次使用引导：Q 版手势指向中间的「心 法」入口 */
.guide {
  position: relative;
  flex: 0 0 auto;
  width: 100%;
  height: 86px;
}
/* 手势放在页面水平正中，正好位于「心 法」图标正下方，手指朝上 */
.guide-hand {
  position: absolute;
  left: 41%;
  top: -40px;
  margin-left: -21px;
  animation: guide-tap 1.3s ease-in-out infinite;
}
.guide-bubble {
  position: absolute;
  left: 42%;
  top: -40px;
  margin-left: 26px;
  max-width: 170px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 13px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.28);
  border: 1px solid var(--n-accentDim);
  box-shadow: 0 12px 26px -20px var(--n-shadow);
  animation: guide-in 0.45s ease-out both;
}
/* 对话框小尾巴：从左侧指向手势 */
.guide-bubble::before,
.guide-bubble::after {
  content: '';
  position: absolute;
  top: 12px;
  width: 0;
  height: 0;
  border-style: solid;
}
.guide-bubble::before {
  left: -9px;
  border-width: 9px 9px 9px 0;
  border-color: transparent var(--n-accentDim) transparent transparent;
}
.guide-bubble::after {
  left: -7.4px;
  border-width: 8px 8px 8px 0;
  border-color: transparent rgba(255, 255, 255, 0.28) transparent transparent;
}
.guide-text {
  font-size: 16px;
  letter-spacing: 0.8px;
  color: var(--n-textOnAccent);
}
.guide-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.guide-btn {
  flex: 0 0 auto;
  padding: 4px 14px;
  border-radius: 999px;
  text-align: center;
  white-space: nowrap;
  font-size: 14px;
  color: var(--n-textDim);
  background: var(--n-bg);
  border: 1px solid var(--n-border);
}
.guide-btn.is-primary {
  color: #fff;
  /* color: var(--n-textOnAccent); */
  background: var(--n-accentDeep);
  border-color: var(--n-accentDeep);
}
@keyframes guide-tap {
  0%,
  100% {
    transform: translateY(0) rotate(12deg);
  }
  50% {
    transform: translateY(-13px) rotate(12deg);
  }
}
@keyframes guide-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 内功咒语：按钮区下方、进度条上方 */
.inner-line {
  flex: 0 0 auto;
  max-width: 100%;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 6px;
}
.inner-tag {
  flex: 0 0 auto;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 9.5px;
  letter-spacing: 1.2px;
  color: var(--n-accentDeep);
  background: var(--n-accentDim);
}
.mantra-slot {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}
.inner-mantra {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.5;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
/* 轮播切换：从下方滑入 */
.quote-in {
  animation: quoteIn 0.52s ease both;
}
@keyframes quoteIn {
  0% {
    opacity: 0;
    transform: translateY(7px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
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
  margin-bottom: auto;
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
.hint-texts {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.hint-tip {
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: var(--n-accentDim);
  opacity: 0.9;
}

.hint-time {
  font-size: 10px;
  letter-spacing: 0.8px;
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}
</style>
