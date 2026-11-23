<script setup lang="ts">
import { computed, ref } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { useGoalsStore } from '@/stores/goals'
import { buildHistoryExport } from '@/logic/history'
import { buildDemoRecords } from '@/logic/weekly'
import { historyBackupFileName } from '@/utils/backup'
import ClearConfirmDialog from '@/components/ClearConfirmDialog.vue'
import { exportTextFile, pickTextFile, showTransferError } from '@/utils/transfer'
import { toast } from '@/utils/ui'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const history = useHistoryStore()
const settings = useSettingsStore()
const goals = useGoalsStore()

/** 演示模式下展示与修行录同源的演示记录（最新在前），真实数据不动 */
const records = computed(() =>
  settings.demo
    ? buildDemoRecords(settings.demoScenario)
        .slice()
        .sort((a, b) => b.at.localeCompare(a.at))
    : history.records
)
const recordCount = computed(() => records.value.length)

type Filter = 'all' | 'goal' | 'habit'
const filter = ref<Filter>('all')
/** 细分筛选：选中的具体目标/心魔名称，空串表示当前类型全部 */
const nameFilter = ref('')
const menuOpen = ref(false)

const list = computed(() => {
  const byType =
    filter.value === 'all' ? records.value : records.value.filter((r) => r.type === filter.value)
  if (!nameFilter.value) return byType
  return byType.filter((r) => r.name === nameFilter.value)
})

/** 下拉选项：当前目标/心魔列表 + 记录里出现过的名字（旧数据改名/删除后也能筛） */
const nameOptions = computed(() => {
  if (filter.value === 'all') return []
  const type = filter.value
  const preset =
    type === 'goal' ? goals.goals.map((g) => g.name) : goals.habits.map((h) => h.name)
  const used = records.value.filter((r) => r.type === type).map((r) => r.name)
  return Array.from(new Set([...preset, ...used].filter(Boolean)))
})

const nameFilterLabel = computed(() => {
  if (nameFilter.value) return nameFilter.value
  return filter.value === 'goal' ? '全部目标' : '全部心魔'
})

/** 分页渲染：先渲染一屏，触底/点击再追加 */
const PAGE_SIZE = 60
const visibleCount = ref(PAGE_SIZE)
const visibleList = computed(() => list.value.slice(0, visibleCount.value))
const hasMore = computed(() => list.value.length > visibleCount.value)

function loadMore() {
  visibleCount.value += PAGE_SIZE
}

function setFilter(f: Filter) {
  filter.value = f
  nameFilter.value = ''
  menuOpen.value = false
  visibleCount.value = PAGE_SIZE
}

function pickName(name: string) {
  nameFilter.value = name
  menuOpen.value = false
  visibleCount.value = PAGE_SIZE
}

/* ---------------- 相对时间 ---------------- */
/** 距今多久：刚刚 / xx分钟前 / xx小时前 / xx天前（渲染时计算，不做定时刷新） */
function agoText(at: string): string {
  const t = new Date(at.replace(/-/g, '/')).getTime()
  if (!Number.isFinite(t)) return ''
  const diff = Date.now() - t
  if (diff < 60000) return '刚刚'
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `${minutes}分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}小时前`
  return `${Math.floor(hours / 24)}天前`
}

/* ---------------- 导入导出 ---------------- */
async function onExport() {
  if (!recordCount.value) {
    toast('还没有可导出的记录')
    return
  }
  try {
    const text = settings.demo ? buildHistoryExport(records.value) : history.exportJson()
    const mode = await exportTextFile(historyBackupFileName(records.value), text)
    toast(
      mode === 'clipboard'
        ? '已复制内容，请粘贴保存为 .json'
        : `已导出 ${recordCount.value} 条${settings.demo ? '演示' : ''}记录`
    )
  } catch (e: any) {
    showTransferError(e, '导出修炼记录失败')
  }
}

async function onImport() {
  if (settings.demo) {
    toast('演示模式下不能导入，请先退出演示模式')
    return
  }
  try {
    const text = await pickTextFile()
    const res = history.importJson(text)
    if (res.error) {
      toast(res.error)
      return
    }
    toast(
      res.skipped ? `导入 ${res.added} 条，跳过 ${res.skipped} 条重复` : `导入 ${res.added} 条`
    )
  } catch (e: any) {
    showTransferError(e, '导入修炼记录失败')
  }
}

/* ---------------- 清除记录 ---------------- */
const clearOpen = ref(false)

function onClear() {
  if (settings.demo) {
    toast('演示模式下不能清除，请先退出演示模式')
    return
  }
  if (!recordCount.value) {
    toast('还没有修炼记录')
    return
  }
  clearOpen.value = true
}

function doClear() {
  history.clear()
  // 序号与目标累计次数同步归零，重新从 1 开始记录
  goals.resetScores()
  setFilter('all')
  visibleCount.value = PAGE_SIZE
  toast('已清除修炼记录')
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="head-left">
        <view class="n-back" @tap="emit('back')">
          <AppIcon name="back" :size="18" tone="textDim" />
        </view>
      </view>
      <text class="n-header-title is-center">修炼轨迹</text>
    </view>

    <view class="n-body">
      <!-- 导入导出：返回下方、列表上方；条数与清空放在这一行最右 -->
      <view class="tool-row">
        <view class="tool-btn" @tap="onImport">导入</view>
        <view class="tool-btn" @tap="onExport">导出</view>
        <view class="tool-right">
          <text class="head-count">{{ recordCount }} 条</text>
          <view class="head-clear" @tap="onClear">
            <AppIcon name="trash" :size="18" tone="textDim" />
          </view>
        </view>
      </view>

      <!-- 筛选 -->
      <view class="filters">
        <view class="filter-chip" :class="{ active: filter === 'all' }" @tap="setFilter('all')">
          全部
        </view>
        <view class="filter-chip" :class="{ active: filter === 'goal' }" @tap="setFilter('goal')">
          目标
        </view>
        <view
          class="filter-chip is-habit"
          :class="{ active: filter === 'habit' }"
          @tap="setFilter('habit')"
        >
          心魔
        </view>

        <!-- 选中目标/心魔后，右侧筛选具体条目 -->
        <view v-if="filter !== 'all'" class="name-filter" :class="filter">
          <view class="name-filter-btn" @tap="menuOpen = !menuOpen">
            <text class="name-filter-text">{{ nameFilterLabel }}</text>
            <view class="name-filter-caret" :class="{ open: menuOpen }" />
          </view>
          <view v-if="menuOpen" class="name-filter-mask" @tap="menuOpen = false" />
          <view v-if="menuOpen" class="name-filter-menu">
            <view
              class="name-filter-item"
              :class="{ active: !nameFilter }"
              @tap="pickName('')"
            >
              {{ filter === 'goal' ? '全部目标' : '全部心魔' }}
            </view>
            <view
              v-for="n in nameOptions"
              :key="n"
              class="name-filter-item"
              :class="{ active: nameFilter === n }"
              @tap="pickName(n)"
            >
              {{ n }}
            </view>
          </view>
        </view>
      </view>

      <!-- 记录列表：最新在最上面 -->
      <view v-if="!list.length" class="n-empty">
        <text class="n-empty-title">还没有修炼记录</text>
        <text class="n-empty-desc">回到首页点一次 +1 / −1，这里就会留下痕迹</text>
      </view>

      <view v-else class="rec-list">
        <view v-for="r in visibleList" :key="r.id" class="rec-row" :class="r.type">
          <view class="rec-top">
            <view class="rec-dot" />
            <text class="rec-name">{{ r.name }}</text>
            <text class="rec-count">{{ r.count }}</text>
          </view>
          <view class="rec-bottom">
            <text class="rec-time">{{ r.at }}</text>
            <text class="rec-ago">{{ agoText(r.at) }}</text>
          </view>
        </view>

        <view v-if="hasMore" class="rec-more" @tap="loadMore">
          加载更多（还有 {{ list.length - visibleCount }} 条）
        </view>
      </view>
    </view>

    <!-- 输入确认 -->
    <ClearConfirmDialog
      v-model:visible="clearOpen"
      title="清除修炼记录"
      :desc="`此操作会删除全部 ${recordCount} 条记录，并把目标与心魔的累计次数归零，且不可恢复。`"
      @confirm="doClear"
    />
  </view>
</template>

<style scoped>
.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* 条数 + 清空：移到「导入 / 导出」行最右 */
.tool-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 4px;
}
.n-header {
  position: relative;
}
.n-header-title.is-center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}
.head-count {
  font-size: 11px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
.head-right {
  display: flex;
  align-items: center;
  gap: 4px;
}
.head-clear {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--n-textDim);
}
.head-clear:active {
  background: rgba(255, 255, 255, 0.62);
}

/* 列表与工具行的间距 */

/* 导入 / 导出 */
.tool-row {
  display: flex;
  gap: 10px;
  padding: 2px 0 2px;
}
.tool-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px 14px;
  border-radius: 999px;
  background: var(--n-accentDim);
  font-size: 12px;
  letter-spacing: 1px;
  /* letter-spacing 会在末字后多留 1px，用左缩进抵消，视觉才真正居中 */
  text-indent: 1px;
  color: var(--n-accentDeep);
}
.tool-btn:active {
  background: var(--n-accentSoft);
}

/* 筛选 */
.filters {
  display: flex;
  gap: 8px;
  margin: 14px 0 12px;
}
.filter-chip {
  padding: 7px 18px;
  border-radius: 999px;
  border: 1px solid var(--n-border);
  background: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  letter-spacing: 1.2px;
  color: var(--n-textDim);
}
.filter-chip.active {
  border-color: var(--n-accentDeep);
  background: var(--n-accentSoft);
  color: var(--n-accentDeep);
  font-weight: 600;
}
.filter-chip.is-habit.active {
  border-color: var(--n-secondaryDeep);
  background: var(--n-secondaryDim);
  color: var(--n-secondaryDeep);
}

/* 具体目标 / 心魔 下拉筛选 */
.name-filter {
  position: relative;
  margin-left: auto;
}
.name-filter-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 116px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--n-border);
  background: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  letter-spacing: 0.8px;
  color: var(--n-textDim);
}
.name-filter.goal .name-filter-btn {
  border-color: var(--n-accentDim);
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
}
.name-filter.habit .name-filter-btn {
  border-color: var(--n-secondaryDim);
  background: var(--n-secondaryDim);
  color: var(--n-secondaryDeep);
}
.name-filter-text {
  max-width: 82px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.name-filter-caret {
  flex: 0 0 auto;
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid currentColor;
  transition: transform 0.16s ease;
}
.name-filter-caret.open {
  transform: rotate(180deg);
}
.name-filter-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 20;
}
.name-filter-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 21;
  min-width: 112px;
  max-height: 224px;
  overflow-y: auto;
  padding: 6px;
  border-radius: 14px;
  border: 1px solid var(--n-border);
  background: var(--n-surface);
  box-shadow: 0 18px 34px -22px var(--n-shadow);
}
.name-filter-item {
  padding: 8px 10px;
  border-radius: 9px;
  font-size: 12.5px;
  letter-spacing: 0.6px;
  white-space: nowrap;
  color: var(--n-textDim);
}
.name-filter-item.active {
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
  font-weight: 600;
}
.name-filter.habit .name-filter-item.active {
  background: var(--n-secondaryDim);
  color: var(--n-secondaryDeep);
}

/* 记录列表 */
.rec-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rec-more {
  margin: 6px 0 2px;
  padding: 11px 0;
  border-radius: 14px;
  border: 1px dashed var(--n-border);
  text-align: center;
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.rec-row {
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
  border-radius: 16px;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  box-shadow: 0 10px 22px -22px var(--n-shadow);
}
.rec-top {
  display: flex;
  align-items: center;
  gap: 11px;
}
.rec-dot {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.rec-row.goal .rec-dot {
  background: var(--n-accentDeep);
  box-shadow: 0 0 0 3px var(--n-accentDim);
}
.rec-row.habit .rec-dot {
  background: var(--n-secondaryDeep);
  box-shadow: 0 0 0 3px var(--n-secondaryDim);
}
.rec-name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--n-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rec-count {
  flex: 0 0 auto;
  font-size: 17px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.rec-row.goal .rec-count {
  color: var(--n-accentDeep);
}
.rec-row.habit .rec-count {
  color: var(--n-secondaryDeep);
}
/* 底部一行：左绝对时间，右相对时间 */
.rec-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-top: 7px;
  padding-left: 19px;
}
.rec-time {
  font-size: 10.5px;
  letter-spacing: 0.5px;
  color: var(--n-textFaint);
  font-variant-numeric: tabular-nums;
}
.rec-ago {
  flex: 0 0 auto;
  font-size: 10.5px;
  letter-spacing: 0.5px;
  color: var(--n-textDim);
}
</style>
