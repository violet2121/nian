<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { buildDemoRecords } from '@/logic/weekly'
import { buildMonthlyCsv, buildMonthlyReport } from '@/logic/report'
import { exportTextFile, showTransferError } from '@/utils/transfer'
import { toast } from '@/utils/ui'

const emit = defineEmits<{ (e: 'back'): void }>()

const history = useHistoryStore()
const settings = useSettingsStore()

function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const month = ref(currentMonth())

const monthLabel = computed(() => {
  const [y, m] = month.value.split('-')
  return `${y}年${Number(m)}月`
})

/** 演示模式下用演示记录，真实模式仍读修炼轨迹；场景与修行录一致 */
const report = computed(() =>
  buildMonthlyReport(
    settings.demo ? buildDemoRecords(settings.demoScenario) : history.records,
    month.value
  )
)

/** 小红花最多展示 12 朵，数量另外用文字说明 */
const flowerCount = computed(() => Math.min(report.value.flowers, 12))

const demonText = computed(() => {
  const r = report.value
  if (!r.demonCount) return '本月心魔未曾现身，道心稳固。'
  if (r.demonStreak >= 2) return `心魔出现 ${r.demonCount} 次，最长连续 ${r.demonStreak} 天。`
  return `心魔出现 ${r.demonCount} 次，都是过路云烟。`
})

const flowerText = computed(() => {
  const r = report.value
  if (!r.goalStreak) return '本月还没有连续修炼，先从明天开始。'
  return `最长连续修炼 ${r.goalStreak} 天，收获 ${r.flowers} 朵小红花。`
})

function onMonthChange(e: any) {
  const v = String(e?.detail?.value || '')
  if (/^\d{4}-\d{2}$/.test(v)) month.value = v
}

const exporting = ref(false)

async function onDownload() {
  if (exporting.value || !report.value.total) return
  exporting.value = true
  try {
    const mode = await exportTextFile(
      `nian-月报-${month.value}.csv`,
      buildMonthlyCsv(report.value),
      'text/csv;charset=utf-8'
    )
    toast(mode === 'clipboard' ? '已复制月报内容，粘贴保存为 .csv 即可' : '月报已导出')
  } catch (e: any) {
    showTransferError(e, '导出月报失败')
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">修仙月报</text>
      <view class="head-hold" />
    </view>

    <view class="month-row">
      <text class="month-hint">查看月份</text>
      <picker mode="date" fields="month" :value="month" @change="onMonthChange">
        <view class="month-chip">
          <text class="month-text">{{ monthLabel }}</text>
          <text class="month-caret">▾</text>
        </view>
      </picker>
    </view>

    <view class="n-body">
      <view class="hero n-card">
        <text class="hero-label">{{ monthLabel }} · 修行小结</text>
        <view class="hero-main">
          <text class="hero-num">{{ report.total }}</text>
          <text class="hero-unit">次修炼</text>
        </view>
        <view class="hero-stats">
          <view class="stat">
            <text class="stat-num">{{ report.activeDays }}</text>
            <text class="stat-label">活跃天数</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ report.goalStreak }}</text>
            <text class="stat-label">最长连续</text>
          </view>
          <view class="stat">
            <text class="stat-num">{{ report.demonCount }}</text>
            <text class="stat-label">心魔出现</text>
          </view>
        </view>
      </view>

      <view v-if="!report.total" class="empty n-card">
        <text class="empty-face">(っ˘ω˘ς)</text>
        <text class="empty-text">这个月还没有留下修炼记录</text>
        <text class="empty-sub">换个月份看看，或从今天开始重新攒一朵小红花。</text>
      </view>

      <template v-else>
        <view class="card n-card flower-card">
          <view class="card-head">
            <text class="card-title">小红花</text>
            <text v-if="report.goalStreak >= 2" class="card-tag">连续目标</text>
          </view>
          <view class="flowers">
            <text v-for="i in flowerCount" :key="i" class="flower">✿</text>
          </view>
          <text class="card-desc">{{ flowerText }}</text>
        </view>

        <view class="card n-card" :class="{ 'demon-calm': !report.kaomoji }">
          <view class="card-head">
            <text class="card-title">{{ report.demonCount ? '心魔出没' : '道心稳固' }}</text>
            <text v-if="report.demonStreak >= 2" class="card-tag">连续心魔</text>
          </view>
          <text class="kaomoji">{{ report.kaomoji || 'ᕕ( ᐛ )ᕗ' }}</text>
          <text class="card-desc">{{ demonText }}</text>
        </view>

        <view class="card n-card">
          <view class="card-head">
            <text class="card-title">常修目标</text>
            <text class="card-tag">TOP 3</text>
          </view>
          <view v-for="(g, i) in report.topGoals" :key="g.name" class="rank-row">
            <text class="rank-idx">{{ i + 1 }}</text>
            <text class="rank-name">{{ g.name }}</text>
            <view class="rank-bar">
              <view class="rank-fill" :style="{ width: g.percent + '%' }" />
            </view>
            <text class="rank-val">{{ g.count }}</text>
          </view>
          <text v-if="!report.topGoals.length" class="card-desc">本月还没有目标记录</text>
        </view>

        <view class="card n-card">
          <view class="card-head">
            <text class="card-title">修炼时段</text>
            <text class="card-tag">习惯规律</text>
          </view>
          <view v-for="p in report.periods" :key="p.label" class="period-row">
            <text class="period-label">{{ p.label }}</text>
            <view class="period-bar">
              <view class="period-fill" :style="{ width: p.percent + '%' }" />
            </view>
            <text class="period-val">{{ p.count }}</text>
          </view>
        </view>

        <view class="summary">
          <text class="summary-text">{{ report.message }}</text>
        </view>
      </template>
    </view>

    <!-- 下载按钮固定在底部，中间内容独立滚动 -->
    <view v-if="report.total" class="footer">
      <view class="download-btn" :class="{ 'is-busy': exporting }" @tap="onDownload">
        {{ exporting ? '正在生成…' : '下载本月月报' }}
      </view>
      <text class="download-tip">
        CSV 可用 Excel / WPS / Numbers 打开；小程序端会以文件形式分享，可先保存到聊天再打开。
      </text>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}
/* 月份选择放在标题下方独立一行，避免小程序端与右上角胶囊重叠 */
.month-row {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px 10px;
}
.month-hint {
  font-size: 11px;
  letter-spacing: 1.2px;
  color: var(--n-textFaint);
}
.month-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
}
.month-text {
  font-size: 12px;
  letter-spacing: 0.6px;
}
.month-caret {
  font-size: 10px;
  opacity: 0.7;
}

.hero {
  padding: 18px 18px 16px;
}
.hero-label {
  font-size: 11px;
  letter-spacing: 1.4px;
  color: var(--n-textFaint);
}
.hero-main {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 6px;
}
.hero-num {
  font-size: 38px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}
.hero-unit {
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.hero-stats {
  display: flex;
  margin-top: 14px;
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
  font-size: 16px;
  font-weight: 600;
}
.stat-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}

.empty {
  margin-top: 12px;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}
.empty-face {
  font-size: 20px;
  color: var(--n-secondaryDeep);
}
.empty-text {
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.empty-sub {
  font-size: 11px;
  line-height: 1.7;
  color: var(--n-textFaint);
}

.card {
  margin-top: 12px;
  padding: 16px 16px 14px;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.card-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1.6px;
}
.card-tag {
  font-size: 10px;
  letter-spacing: 1px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
}
.card-desc {
  display: block;
  margin-top: 10px;
  font-size: 11.5px;
  line-height: 1.7;
  color: var(--n-textDim);
}

.flower-card {
  background: linear-gradient(165deg, #fdf0dd 0%, #fdf8ef 62%, #fffdf8 100%);
}
.flowers {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 10px;
  font-size: 22px;
  line-height: 1.3;
}
.flower {
  font-size: 21px;
  line-height: 1.2;
  color: #c0392b;
  text-shadow: 0 1px 0 rgba(192, 57, 43, 0.18);
  animation: flower-in 0.4s ease both;
}
@keyframes flower-in {
  from {
    opacity: 0;
    transform: scale(0.5) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.kaomoji {
  display: block;
  margin-top: 10px;
  font-size: 22px;
  letter-spacing: 1px;
  color: var(--n-secondaryDeep);
}
.demon-calm .kaomoji {
  color: var(--n-textDim);
}

.rank-row,
.period-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 11px;
}
.rank-idx {
  width: 14px;
  font-size: 11px;
  color: var(--n-textFaint);
}
.rank-name {
  width: 78px;
  font-size: 12px;
  letter-spacing: 0.6px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.rank-bar,
.period-bar {
  flex: 1 1 auto;
  height: 6px;
  border-radius: 999px;
  background: var(--n-border);
  overflow: hidden;
}
.rank-fill,
.period-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--n-accent), var(--n-accentDeep));
}
.period-bar {
  height: 5px;
}
.period-fill {
  background: linear-gradient(90deg, var(--n-secondary), var(--n-secondaryDeep));
}
.rank-val,
.period-val {
  width: 26px;
  text-align: right;
  font-size: 11px;
  color: var(--n-textDim);
}
.period-label {
  width: 32px;
  font-size: 11.5px;
  letter-spacing: 0.6px;
  color: var(--n-textDim);
}

.summary {
  margin-top: 16px;
  padding: 0 8px;
  text-align: center;
}
.summary-text {
  font-size: 12px;
  line-height: 1.9;
  letter-spacing: 0.7px;
  color: var(--n-textDim);
}

.footer {
  flex: 0 0 auto;
  padding: 10px 18px calc(14px + env(safe-area-inset-bottom, 0px));
  background: var(--n-bg);
  border-top: 1px solid var(--n-border);
}
.download-btn {
  margin-top: 0;
  height: 46px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13.5px;
  letter-spacing: 1.6px;
  color: var(--n-textOnAccent);
  background: linear-gradient(135deg, var(--n-accent), var(--n-accentDeep));
  box-shadow: 0 14px 26px -18px var(--n-shadow);
}
.download-btn:active {
  opacity: 0.82;
}
.download-btn.is-busy {
  opacity: 0.6;
  pointer-events: none;
}
.download-tip {
  display: block;
  margin: 8px 6px 0;
  font-size: 10.5px;
  line-height: 1.7;
  text-align: center;
  color: var(--n-textFaint);
}
</style>
