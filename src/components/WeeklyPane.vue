<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import WeekBarChart from '@/components/ui/WeekBarChart.vue'
import PieChart from '@/components/ui/PieChart.vue'
import HourBarChart from '@/components/ui/HourBarChart.vue'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { useGoalsStore } from '@/stores/goals'
import { buildDemoRecords, buildWeeklyReport, endOfWeek, startOfWeek, DEMO_SCENARIOS } from '@/logic/weekly'

const emit = defineEmits<{ (e: 'back'): void }>()

const history = useHistoryStore()
const settings = useSettingsStore()
const goals = useGoalsStore()

/** 0 = 本周，-1 = 上周… */
const weekOffset = ref(0)

/** 演示场景切换（仅演示模式可见），与月报 / 修炼轨迹共用同一份演示数据 */
const scenario = computed(
  () => DEMO_SCENARIOS.find((s) => s.id === settings.demoScenario) || DEMO_SCENARIOS[0]
)

function nextScenario() {
  const idx = DEMO_SCENARIOS.findIndex((s) => s.id === settings.demoScenario)
  settings.setDemoScenario(DEMO_SCENARIOS[(idx + 1) % DEMO_SCENARIOS.length].id)
  weekOffset.value = 0
  selectedDay.value = -1
}

const monday = computed(() => {
  const d = startOfWeek(new Date())
  d.setDate(d.getDate() + weekOffset.value * 7)
  return d
})

/** 当前周以今天为界（未来是迷雾），历史周与演示模式展示整周 */
const refDate = computed(() => {
  if (settings.demo || weekOffset.value !== 0) return endOfWeek(monday.value)
  return new Date()
})

const records = computed(() =>
  settings.demo ? buildDemoRecords(scenario.value) : history.records
)

/** 心魔配置数量：自定义心魔 + 1 个系统心魔 */
const demonCount = computed(() =>
  settings.demo ? scenario.value.demonCount ?? 3 : goals.habits.length + 1
)
const report = computed(() => buildWeeklyReport(records.value, refDate.value, demonCount.value))

const showGoal = ref(true)
const showDemon = ref(true)
const selectedDay = ref(-1)
const pieSelected = ref<'goal' | 'demon'>('demon')

const total = computed(() => report.value.goalTotal + report.value.demonTotal)
const goalPercent = computed(() =>
  total.value ? Math.round((report.value.goalTotal / total.value) * 100) : 0
)
const demonPercent = computed(() => (total.value ? 100 - goalPercent.value : 0))

const hourValues = computed(() =>
  report.value.hourly.map((h) => (pieSelected.value === 'demon' ? h.demon : h.goal))
)
const hourColor = computed(() => (pieSelected.value === 'demon' ? '#537363' : '#d9a441'))
const hourTitle = computed(() =>
  pieSelected.value === 'demon' ? '心魔 24 小时分布' : '修为 24 小时分布'
)

const dayDetail = computed(() => {
  const d = report.value.days[selectedDay.value]
  if (!d) return ''
  if (d.status === 'mist') return `${d.label} · 道途未启`
  if (d.status === 'void') return `${d.label} · 断签，心魔趁虚而入`
  return `${d.label} · 修为 ${d.goal} 次 · 心魔 ${d.demon} 次`
})

function prevWeek() {
  weekOffset.value -= 1
  selectedDay.value = -1
}

function nextWeek() {
  if (weekOffset.value >= 0) return
  weekOffset.value += 1
  selectedDay.value = -1
}

function onSelectDay(index: number) {
  selectedDay.value = selectedDay.value === index ? -1 : index
}

function onPieSelect(kind: 'goal' | 'demon') {
  pieSelected.value = kind
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">修行录</text>
      <view class="head-hold" />
    </view>

    <!-- 周切换：放在标题下方，避免与小程序胶囊重叠 -->
    <view class="week-bar">
      <view class="week-btn" @tap="prevWeek">‹</view>
      <view class="week-center">
        <view class="week-line">
          <text class="week-title">第 {{ report.weekNo }} 周</text>
          <text v-if="weekOffset === 0" class="week-tag">本周</text>
        </view>
        <text class="week-range">{{ report.rangeText }}</text>
      </view>
      <view class="week-btn" :class="{ 'is-off': weekOffset >= 0 }" @tap="nextWeek">›</view>
    </view>

    <view class="n-body">
      <!-- 本周概览 -->
      <view class="summary n-card">
        <view class="tier-row">
          <view class="tier-main">
            <text class="tier-name">{{ report.title }}</text>
            <text class="tier-sub">{{ report.subtitle }}</text>
          </view>
          <view v-if="settings.demo" class="demo-switch" @tap="nextScenario">
            <text class="demo-switch-text">演示切换</text>
            <!-- <text class="demo-switch-text">{{ scenario.name }}</text> -->
            <text class="demo-switch-icon">⇄</text>
          </view>
        </view>
        <view class="stats">
          <view class="stat">
            <text class="stat-num is-goal">{{ report.goalTotal }}</text>
            <text class="stat-label">修为</text>
          </view>
          <view class="stat">
            <text class="stat-num is-demon">{{ report.demonTotal }}</text>
            <text class="stat-label">心魔</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ report.activeDays }}</text>
            <text class="stat-label">活跃天数</text>
          </view>
        </view>
      </view>

      <!-- 本周建议 -->
      <view class="card n-card">
        <view class="card-head">
          <text class="card-title">本周建议</text>
          <text class="card-tag">微习惯复盘</text>
        </view>
        <text class="insight-text">{{ report.insight }}</text>
      </view>

      <!-- 七日对比 -->
      <view class="card n-card">
        <view class="card-head">
          <text class="card-title">七日对比</text>
          <view class="legend">
            <view class="lg" :class="{ 'is-off': !showGoal }" @tap="showGoal = !showGoal">
              <text class="lg-dot is-goal" />
              <text class="lg-text">修为</text>
            </view>
            <view class="lg" :class="{ 'is-off': !showDemon }" @tap="showDemon = !showDemon">
              <text class="lg-dot is-demon" />
              <text class="lg-text">心魔</text>
            </view>
          </view>
        </view>
        <WeekBarChart
          :days="report.days"
          :show-goal="showGoal"
          :show-demon="showDemon"
          :selected="selectedDay"
          @select="onSelectDay"
        />
        <text class="chart-note">
          {{ selectedDay >= 0 ? dayDetail : '点击柱状图查看当天明细 · 点击图例切换系列' }}
        </text>
      </view>

      <!-- 分布 + 24 小时 -->
      <view class="card n-card">
        <view class="card-head">
          <text class="card-title">修为与心魔</text>
          <text class="card-tag">点击扇区切换</text>
        </view>
        <view class="dist-row">
          <PieChart
            :goal="report.goalTotal"
            :demon="report.demonTotal"
            :selected="pieSelected"
            @select="onPieSelect"
          />
          <view class="dist-legend">
            <view
              class="dist-item"
              :class="{ 'is-active': pieSelected === 'goal' }"
              @tap="onPieSelect('goal')"
            >
              <text class="lg-dot is-goal" />
              <text class="dist-name">修为</text>
              <text class="dist-val">{{ report.goalTotal }}</text>
              <text class="dist-pct">{{ goalPercent }}%</text>
            </view>
            <view
              class="dist-item"
              :class="{ 'is-active': pieSelected === 'demon' }"
              @tap="onPieSelect('demon')"
            >
              <text class="lg-dot is-demon" />
              <text class="dist-name">心魔</text>
              <text class="dist-val">{{ report.demonTotal }}</text>
              <text class="dist-pct">{{ demonPercent }}%</text>
            </view>
            <text class="dist-tip">点击深绿心魔扇区，下方查看 24 小时心魔分布</text>
          </view>
        </view>

        <view class="hour-block">
          <text class="hour-title">{{ hourTitle }}</text>
          <HourBarChart :values="hourValues" :color="hourColor" />
        </view>
      </view>

      <!-- 因果录 -->
      <view class="card n-card">
        <view class="card-head">
          <text class="card-title">因果录</text>
          <text class="card-tag">本周</text>
        </view>
        <view v-for="(e, i) in report.events" :key="i" class="event" :class="e.kind">
          <text class="event-icon">{{ e.kind === 'good' ? '✿' : '☁' }}</text>
          <view class="event-main">
            <text class="event-title">{{ e.title }}</text>
            <text class="event-desc">{{ e.desc }}</text>
          </view>
        </view>
        <text v-if="!report.events.length" class="card-desc">
          本周尚无可记之事，明日再来写入因果。
        </text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.week-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 18px;
  padding: 8px 10px;
  border-radius: 14px;
  background: var(--n-accentDim);
}
.week-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--n-accentDeep);
  background: rgba(255, 255, 255, 0.6);
}
.week-btn:active {
  opacity: 0.7;
}
.week-btn.is-off {
  opacity: 0.3;
  pointer-events: none;
}
.week-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.week-line {
  display: flex;
  align-items: center;
  gap: 6px;
}
.week-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.4px;
  color: var(--n-accentDeep);
}
.week-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  color: var(--n-accentDeep);
}
.week-range {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}

.summary {
  padding: 18px 16px 14px;
}
.tier-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.tier-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
}
.demo-switch {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #f1c66d, #d9a441);
  box-shadow: 0 8px 16px -10px rgba(184, 134, 47, 0.9);
  transform: translateY(-2px);
}
.demo-switch:active {
  transform: translateY(-1px) scale(0.96);
}
.demo-switch-text {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.6px;
  color: #4a3512;
}
.demo-switch-icon {
  font-size: 12px;
  color: #4a3512;
}
.tier-name {
  display: block;
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 3px;
  color: var(--n-accentDeep);
}
.tier-sub {
  display: block;
  margin-top: 5px;
  font-size: 11px;
  letter-spacing: 1.6px;
  color: var(--n-textDim);
}
.stats {
  display: flex;
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid var(--n-border);
}
.stat {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.stat-num {
  font-size: 18px;
  font-weight: 600;
}
.stat-num.is-goal {
  color: #b9862f;
}
.stat-num.is-demon {
  color: #537363;
}
.stat-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}

.card {
  margin-top: 12px;
  padding: 16px 12px 12px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
}
.card-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.6px;
}
.card-tag {
  font-size: 10px;
  letter-spacing: 0.8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
}
.legend {
  display: flex;
  align-items: center;
  gap: 8px;
}
.lg {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--n-border);
  transition: opacity 0.15s ease;
}
.lg.is-off {
  opacity: 0.35;
}
.lg-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: 0 0 auto;
}
.lg-dot.is-goal {
  background: #d9a441;
}
.lg-dot.is-demon {
  background: #537363;
}
.lg-text {
  font-size: 10px;
  color: var(--n-textDim);
}
.chart-note {
  display: block;
  margin: 6px 4px 2px;
  font-size: 10px;
  letter-spacing: 0.4px;
  text-align: center;
  color: var(--n-textFaint);
}

.dist-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.dist-legend {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dist-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border-radius: 12px;
  border: 1px solid var(--n-border);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dist-item.is-active {
  border-color: rgba(217, 164, 65, 0.5);
  background: rgba(217, 164, 65, 0.06);
}
.dist-name {
  font-size: 11.5px;
  color: var(--n-textDim);
}
.dist-val {
  margin-left: auto;
  font-size: 14px;
  font-weight: 600;
}
.dist-pct {
  width: 32px;
  text-align: right;
  font-size: 10px;
  color: var(--n-textFaint);
}
.dist-tip {
  font-size: 10px;
  line-height: 1.6;
  color: var(--n-textFaint);
}

.hour-block {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--n-border);
}
.hour-title {
  display: block;
  padding: 0 4px;
  font-size: 11.5px;
  letter-spacing: 1.2px;
  color: var(--n-textDim);
}

.event {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 12px;
  padding: 0 4px;
}
.event-icon {
  width: 18px;
  font-size: 15px;
  line-height: 1.5;
  text-align: center;
}
.event.good .event-icon {
  color: #c0392b;
}
.event.bad .event-icon {
  color: #7f8b94;
}
.event-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.event-title {
  font-size: 12.5px;
  letter-spacing: 0.8px;
}
.event-desc {
  font-size: 10.5px;
  line-height: 1.6;
  color: var(--n-textFaint);
}
.card-desc {
  display: block;
  margin: 10px 4px 0;
  font-size: 11.5px;
  line-height: 1.7;
  color: var(--n-textDim);
}

.insight-text {
  display: block;
  margin: 10px 4px 2px;
  font-size: 12px;
  line-height: 1.85;
  letter-spacing: 0.3px;
  color: var(--n-textDim);
}
</style>
