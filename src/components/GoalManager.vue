<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useGoalsStore } from '@/stores/goals'
import { MAX_HOME_COUNT, useSettingsStore } from '@/stores/settings'
import { LIMITS, templatesOf, type GoalItem, type GoalType } from '@/logic/goals'
import { confirmModal, toast } from '@/utils/ui'
import { useBackGuard } from '@/utils/back-guard'
import { exportTextFile, pickTextFile, showTransferError } from '@/utils/transfer'
import ClearConfirmDialog from '@/components/ClearConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const goals = useGoalsStore()
const settings = useSettingsStore()
/** 首页展示设置弹层 */
const settingOpen = ref(false)

/* ---------------- 拖动排序 ---------------- */
/** 行高 62 + 间距 10 */
const STEP = 72

interface DragState {
  type: GoalType
  from: number
  to: number
  startY: number
  offset: number
  id: string
}

const drag = ref<DragState | null>(null)
let pressTimer: ReturnType<typeof setTimeout> | null = null
let pressStartY = 0
let suppressTap = false

function clearPress() {
  if (pressTimer) {
    clearTimeout(pressTimer)
    pressTimer = null
  }
}

function onTouchStart(e: any, type: GoalType, index: number, item: GoalItem) {
  pressStartY = e.touches[0].clientY
  clearPress()
  pressTimer = setTimeout(() => {
    drag.value = { type, from: index, to: index, startY: pressStartY, offset: 0, id: item.id }
  }, 420)
}

function onTouchMove(e: any) {
  const y = e.touches[0].clientY
  if (!drag.value) {
    if (Math.abs(y - pressStartY) > 8) clearPress()
    return
  }
  if (e.preventDefault) e.preventDefault()
  const list = drag.value.type === 'goal' ? goals.goals : goals.habits
  const raw = drag.value.from + Math.round((y - drag.value.startY) / STEP)
  drag.value.to = Math.max(0, Math.min(list.length - 1, raw))
  drag.value.offset = y - drag.value.startY
}

function onTouchEnd() {
  clearPress()
  if (!drag.value) return
  const { type, from, to } = drag.value
  goals.moveWithinType(type, from, to)
  drag.value = null
  suppressTap = true
  setTimeout(() => (suppressTap = false), 260)
}

function rowStyle(type: GoalType, index: number, id: string) {
  if (!drag.value || drag.value.type !== type) return {}
  if (drag.value.id === id) {
    return { transform: `translateY(${drag.value.offset}px)`, transition: 'none', zIndex: 6 }
  }
  const { from, to } = drag.value
  if (from < to && index > from && index <= to) return { transform: `translateY(-${STEP}px)` }
  if (from > to && index >= to && index < from) return { transform: `translateY(${STEP}px)` }
  return {}
}

function isDragging(type: GoalType, id: string) {
  return !!drag.value && drag.value.type === type && drag.value.id === id
}

/* ---------------- 表单 ---------------- */
const sheetOpen = ref(false)
const editingId = ref('')
const editingCreatedAt = ref('')
const form = reactive({
  type: 'goal' as GoalType,
  name: '',
  mantra: '',
  note: ''
})

const templateList = computed(() => templatesOf(form.type))

/** 类型切换后的暖心提示：目标=积累美好，心魔=训练大脑 */
const typeHint = computed(() =>
  form.type === 'habit'
    ? '写下你想要改变的行为，每次克制心魔都是在训练大脑走向更好的目标。'
    : '为人生增添美好事物。'
)

function resetForm() {
  editingId.value = ''
  editingCreatedAt.value = ''
  form.type = 'goal'
  form.name = ''
  form.mantra = ''
  form.note = ''
}

function openCreate(type: GoalType = 'goal') {
  resetForm()
  form.type = type
  sheetOpen.value = true
}

function openEdit(item: GoalItem) {
  if (suppressTap) return
  editingId.value = item.id
  editingCreatedAt.value = item.createdAt
  form.type = item.type
  form.name = item.name
  form.mantra = item.mantra
  form.note = item.note
  sheetOpen.value = true
}

function closeSheet() {
  sheetOpen.value = false
}

function switchType(type: GoalType) {
  form.type = type
  if (!editingId.value) {
    form.name = ''
    form.mantra = ''
  }
}

function useTemplate(name: string, mantra: string) {
  form.name = name
  form.mantra = mantra
}

function saveForm() {
  const name = form.name.trim()
  if (!name) {
    toast('请先给目标起个名字')
    return
  }
  if (editingId.value) {
    goals.update(editingId.value, { name, mantra: form.mantra, note: form.note })
    toast('已修改')
  } else {
    goals.add({ type: form.type, name, mantra: form.mantra, note: form.note })
    toast('已添加')
  }
  sheetOpen.value = false
}

async function removeCurrent() {
  if (!editingId.value) return
  const ok = await confirmModal({
    title: '删除确认',
    content: '删除后该目标将从列表与首页移除，是否继续？',
    confirmText: '删除'
  })
  if (!ok) return
  goals.remove(editingId.value)
  sheetOpen.value = false
  toast('已删除')
}

/** 内功为系统目标，不可编辑与删除 */
function onInnerTap() {
  toast('内功是系统目标，不可修改或删除')
}

/** 系统心魔与内功对称：不可编辑与删除 */
function onDemonTap() {
  toast('心魔是系统心魔，不可修改或删除')
}

/* ---------------- 导入导出（真实文件） ---------------- */
function exportFileName() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `nian-目标-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}

async function onExport() {
  if (!goals.count) {
    toast('还没有可导出的内容')
    return
  }
  try {
    const mode = await exportTextFile(exportFileName(), goals.exportJson())
    toast(mode === 'clipboard' ? '已复制内容，请粘贴保存为 .json' : `已导出 ${goals.count} 项`)
  } catch (e: any) {
    showTransferError(e, '导出目标失败')
  }
}

async function onImport() {
  try {
    const text = await pickTextFile()
    const res = goals.importJson(text)
    if (res.error) {
      toast(res.error)
      return
    }
    toast(
      res.skipped ? `导入 ${res.added} 项，跳过 ${res.skipped} 项重复` : `导入 ${res.added} 项`
    )
  } catch (e: any) {
    showTransferError(e, '导入目标失败')
  }
}

/* ---------------- 清除所有目标 ---------------- */
const clearGoalsOpen = ref(false)

/* 返回键优先关闭抽屉与弹层 */
useBackGuard(
  () => sheetOpen.value || settingOpen.value || clearGoalsOpen.value,
  () => {
    sheetOpen.value = false
    settingOpen.value = false
    clearGoalsOpen.value = false
  }
)

async function askClearGoals() {
  if (!goals.count) {
    toast('还没有可清除的目标')
    return
  }
  clearGoalsOpen.value = true
}

function doClearGoals() {
  goals.clear()
  settingOpen.value = false
  toast('已清除目标与心魔')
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
      <text class="n-header-title is-center">目标管理</text>
    </view>

    <view class="n-body">
      <!-- 导入导出：返回图标下方、列表上方；设置图标放在这一行最右 -->
      <view class="tool-row">
        <view class="tool-btn" @tap="onImport">导入</view>
        <view class="tool-btn" @tap="onExport">导出</view>
        <view class="tool-gear" @tap="settingOpen = true">
          <AppIcon name="gear" :size="19" tone="textDim" />
        </view>
      </view>


      <!-- 空状态引导 -->
      <view v-if="!goals.count" class="n-empty">
        <view class="empty-art">
          <AppIcon name="empty-goals" :w="120" :h="96" tone="accentDeep" />
        </view>
        <text class="n-empty-title">还没有添加目标</text>
        <text class="n-empty-desc">把想改掉的心魔、想养成的目标写下来</text>
        <text class="n-empty-desc">每完成一次，就在首页点一次 +1</text>
        <view class="empty-actions">
          <view class="n-btn empty-btn" @tap="openCreate('goal')">添加目标</view>
          <view class="n-btn-ghost empty-btn" @tap="openCreate('habit')">记录心魔</view>
        </view>
      </view>

      <!-- 列表 -->
      <template v-else>
        <!-- 目标 -->
        <view class="sec-head">
          <text class="n-sec-title">目标 · {{ goals.goals.length }}</text>
          <text class="sec-tip">长按拖动排序</text>
        </view>
        <view v-if="!goals.goals.length" class="sec-empty">
          <text class="sec-empty-text">还没有目标</text>
          <text class="sec-empty-link" @tap="openCreate('goal')">+ 添加</text>
        </view>
        <view class="goal-list">
          <view v-for="(it, i) in goals.goals" :key="it.id" class="goal-row"
            :class="{ dragging: isDragging('goal', it.id) }" :style="rowStyle('goal', i, it.id)"
            @touchstart="onTouchStart($event, 'goal', i, it)" @touchmove.stop="onTouchMove" @touchend="onTouchEnd"
            @touchcancel="onTouchEnd" @tap="openEdit(it)">
            <view class="row-index" :class="{ top: i < settings.goalCount }">{{ i + 1 }}</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ it.name }}</text>
                <text class="row-badge">{{ it.score }}</text>
              </view>
              <text class="row-mantra">{{ it.mantra || '尚未写下咒语' }}</text>
            </view>
            <text class="row-grip">⋮⋮</text>
          </view>
          <!-- 系统内功：固定排在目标项最后一个 -->
          <view class="goal-row is-inner" @tap="onInnerTap">
            <view class="row-index top is-inner">功</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ goals.inner.name }}</text>
                <text class="row-badge">默认目标</text>
                <text class="row-badge">{{ goals.inner.score }}</text>
              </view>
              <text class="row-mantra">{{ goals.inner.mantra }}</text>
            </view>
          </view>
        </view>

        <!-- 心魔 -->
        <view class="sec-head">
          <text class="n-sec-title">心魔 · {{ goals.habits.length }}</text>
          <text class="sec-tip">长按拖动排序</text>
        </view>
        <view v-if="!goals.habits.length" class="sec-empty">
          <text class="sec-empty-text">还没有心魔</text>
          <text class="sec-empty-link" @tap="openCreate('habit')">+ 添加</text>
        </view>
        <view class="goal-list">
          <view v-for="(it, i) in goals.habits" :key="it.id" class="goal-row"
            :class="{ dragging: isDragging('habit', it.id) }" :style="rowStyle('habit', i, it.id)"
            @touchstart="onTouchStart($event, 'habit', i, it)" @touchmove.stop="onTouchMove" @touchend="onTouchEnd"
            @touchcancel="onTouchEnd" @tap="openEdit(it)">
            <view class="row-index is-habit" :class="{ top: i < settings.habitCount }">{{ i + 1 }}</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ it.name }}</text>
                <text class="row-badge is-habit">{{ it.score }}</text>
              </view>
              <text class="row-mantra">{{ it.mantra || '尚未写下咒语' }}</text>
            </view>
            <text class="row-grip">⋮⋮</text>
          </view>
          <!-- 系统心魔：固定排在心魔项最后一个 -->
          <view class="goal-row is-demon" @tap="onDemonTap">
            <view class="row-index is-habit is-inner">魔</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ goals.demon.name }}</text>
                <text class="row-badge is-habit">默认心魔</text>
                <text class="row-badge is-habit">{{ goals.demon.score }}</text>
              </view>
              <text class="row-mantra">{{ goals.demon.mantra }}</text>
            </view>
          </view>
        </view>
      </template>
    </view>

    <!-- 新增按钮：固定在底部，内容区独立滚动 -->
    <view v-if="goals.count" class="fab-bar">
      <view class="n-btn" @tap="openCreate('goal')">添加目标 / 心魔</view>
      <text class="list-foot">
        首页显示前 {{ settings.goalCount }} 项目标 · 前 {{ settings.habitCount }} 项心魔
      </text>
    </view>

    <!-- 新增 / 编辑 -->
    <view v-if="sheetOpen" class="n-mask" @tap="closeSheet">
      <view class="n-sheet sheet-tall" @tap.stop>
        <view class="n-sheet-head">
          <text class="n-sheet-title">{{ editingId ? '编辑' : '添加' }}</text>
          <text class="n-sheet-close" @tap="closeSheet">关闭</text>
        </view>

        <!-- 小程序端：enhanced + show-scrollbar 才能真正隐藏纵向滚动条 -->
        <scroll-view scroll-y enhanced :show-scrollbar="false" class="n-sheet-body">
          <!-- 类型 -->
          <view class="type-row">
            <view class="n-chip" :class="{ 'is-active': form.type === 'goal' }" @tap="switchType('goal')">目标 +1</view>
            <view class="n-chip is-habit" :class="{ 'is-active': form.type === 'habit' }" @tap="switchType('habit')">
              心魔 −1
            </view>
          </view>

          <!-- 温馨提示：随目标 / 心魔切换 -->
          <view class="type-hint" :class="form.type === 'habit' ? 'is-habit' : 'is-goal'">
            <text class="type-hint-text">{{ typeHint }}</text>
          </view>

          <!-- 模板 -->
          <text class="n-label mt-4 mb-2 inline-block">快速选择</text>
          <view class="chip-wrap">
            <view v-for="t in templateList" :key="t.name" class="n-chip"
              :class="{ 'is-active': form.name === t.name, 'is-habit': form.type === 'habit' }"
              @tap="useTemplate(t.name, t.mantra)">
              {{ t.name }}
            </view>
          </view>

          <!-- 名称 -->
          <view class="n-field">
            <view class="n-field-head">
              <text class="n-label">名称</text>
              <text class="n-count">{{ form.name.length }}/{{ LIMITS.name }}</text>
            </view>
            <view class="n-input">
              <input v-model="form.name" :maxlength="LIMITS.name" placeholder="如：熬夜" placeholder-class="n-ph" />
            </view>
          </view>

          <!-- 咒语 -->
          <view class="n-field">
            <view class="n-field-head">
              <text class="n-label">咒语（一句鼓励）</text>
              <text class="n-count">{{ form.mantra.length }}/{{ LIMITS.mantra }}</text>
            </view>
            <view class="n-input">
              <input v-model="form.mantra" :maxlength="LIMITS.mantra" placeholder="如：早睡，是最好的修行"
                placeholder-class="n-ph" />
            </view>
          </view>

          <!-- 备注 -->
          <view class="n-field">
            <view class="n-field-head">
              <text class="n-label">备注</text>
              <text class="n-count">{{ form.note.length }}/{{ LIMITS.note }}</text>
            </view>
            <view class="n-textarea">
              <textarea v-model="form.note" :maxlength="LIMITS.note" placeholder="写下原因或具体做法"
                placeholder-class="n-ph" :auto-height="true" />
            </view>
          </view>

          <text v-if="editingId" class="edit-meta">创建于 {{ editingCreatedAt }}</text>
        </scroll-view>

        <view class="n-sheet-foot">
          <view class="n-btn" @tap="saveForm">保存</view>
          <view v-if="editingId" class="n-btn-danger del-btn" @tap="removeCurrent">删除</view>
        </view>
      </view>
    </view>

    <!-- 首页展示设置 -->
    <view v-if="settingOpen" class="n-mask" @tap="settingOpen = false">
      <view class="n-sheet pb-10" @tap.stop>
        <view class="n-sheet-head">
          <text class="n-sheet-title">设置</text>
          <text class="n-sheet-close" @tap="settingOpen = false">关闭</text>
        </view>
        <view class="n-sheet-body">
          <view class="opt-head ">
            <text class="opt-label">首页目标按钮数量</text>
            <text class="opt-value">{{ settings.goalCount }} 个</text>
          </view>
          <view class="count-row">
            <view v-for="n in MAX_HOME_COUNT" :key="'goal-' + n" class="count-opt"
              :class="{ active: settings.goalCount === n }" @tap="settings.setGoalCount(n)">
              {{ n }}
            </view>
          </view>
          <view class="opt-head opt-head-gap">
            <text class="opt-label">首页心魔按钮数量</text>
            <text class="opt-value">{{ settings.habitCount }} 个</text>
          </view>
          <view class="count-row">
            <view v-for="n in MAX_HOME_COUNT" :key="'habit-' + n" class="count-opt is-habit"
              :class="{ active: settings.habitCount === n }" @tap="settings.setHabitCount(n)">
              {{ n }}
            </view>
          </view>
          <text class="opt-hint">默认 1 个。一个阶段专心克服一个心魔更容易成功哦！</text>
          <text class="opt-hint">
            默认 3 个，最多 5 个；只展示排序在前的项目，长按列表可拖动调整顺序。内功不占用按钮，点圆圈空白处即可 +1。
          </text>

          <view class="danger-row" @tap="askClearGoals">
            <view class="danger-main">
              <text class="danger-title">清除所有目标数据</text>
              <text class="danger-sub">删除全部目标与心魔，内功保留</text>
            </view>
            <text class="danger-arrow">›</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 输入确认 -->
    <ClearConfirmDialog v-model:visible="clearGoalsOpen" title="清除所有目标数据" desc="此操作会删除全部目标与心魔（内功保留），且不可恢复。"
      @confirm="doClearGoals" />
  </view>
</template>

<style scoped>
.head-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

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

/* 标题绝对居中，不受左右两侧宽度影响 */
.n-header {
  position: relative;
}

/* 设置图标：移到「导入 / 导出」行最右 */
.tool-gear {
  margin-left: auto;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.tool-gear:active {
  background: rgba(255, 255, 255, 0.62);
}

.n-header-title.is-center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}

.head-right {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--n-textDim);
}

.head-right:active {
  background: rgba(255, 255, 255, 0.62);
}

/* 小程序右上角被微信胶囊占用，设置按钮左移避让 */
/* #ifdef MP-WEIXIN */
.head-right {
  margin-right: 96px;
}

/* #endif */

/* 首页展示设置 */
.opt-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 2px 2px 12px;
}

.opt-label {
  font-size: 13px;
  letter-spacing: 0.8px;
  color: var(--n-text);
}

.opt-value {
  font-size: 12px;
  font-weight: 600;
  color: var(--n-accentDeep);
}

.count-row {
  display: flex;
  gap: 10px;
}

.count-opt {
  flex: 1 1 0;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  border: 1px solid var(--n-border);
  background: rgba(255, 255, 255, 0.55);
  font-size: 15px;
  font-weight: 600;
  color: var(--n-textDim);
}

.count-opt.active {
  border-color: var(--n-accentDeep);
  background: var(--n-accentSoft);
  color: var(--n-accentDeep);
}

.opt-hint {
  display: block;
  margin-top: 12px;
  font-size: 10.5px;
  line-height: 1.7;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}

.opt-head-gap {
  margin-top: 20px;
}

.count-opt.is-habit.active {
  border-color: var(--n-secondaryDeep);
  background: var(--n-secondaryDim);
  color: var(--n-secondaryDeep);
}

/* 清除所有目标 */
.danger-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 22px;
  padding: 13px 14px;
  border-radius: 14px;
  border: 1px solid var(--n-border);
  background: rgba(255, 255, 255, 0.55);
}

.danger-row:active {
  background: var(--n-dangerDim);
}

.danger-main {
  flex: 1 1 auto;
  min-width: 0;
}

.danger-title {
  display: block;
  font-size: 13px;
  letter-spacing: 0.8px;
  color: var(--n-danger);
}

.danger-sub {
  display: block;
  margin-top: 3px;
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}

.danger-arrow {
  flex: 0 0 auto;
  font-size: 16px;
  color: var(--n-textFaint);
}

/* 空状态 */
.empty-art {
  width: 120px;
  height: 96px;
  color: var(--n-accentDeep);
}

.empty-actions {
  display: flex;
  gap: 10px;
  width: 100%;
  margin-top: 22px;
}

.empty-btn {
  flex: 1 1 0;
  letter-spacing: 1px;
}

/* 分组标题 */
.sec-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-right: 4px;
}

.sec-head .n-sec-title {
  margin-top: 26px;
}

.sec-tip {
  font-size: 10px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  opacity: 0.75;
}

.sec-empty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 14px;
  border-radius: 14px;
  border: 1px dashed var(--n-border);
  background: rgba(255, 255, 255, 0.35);
}

.sec-empty-text {
  font-size: 12px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}

.sec-empty-link {
  font-size: 12px;
  letter-spacing: 0.8px;
  color: var(--n-accentDeep);
}

/* 列表行：高度必须与 STEP-间距 对齐 */
.goal-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.goal-row {
  height: 62px;
  flex: 0 0 62px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 13px;
  border-radius: 16px;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  box-shadow: 0 10px 22px -20px var(--n-shadow);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
  position: relative;
}

.goal-row.dragging {
  box-shadow: 0 20px 34px -18px var(--n-shadow);
  border-color: var(--n-accentDim);
  background: linear-gradient(180deg, var(--n-surface), var(--n-surface));
}

.row-index {
  flex: 0 0 22px;
  height: 22px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--n-textFaint);
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--n-border);
  font-variant-numeric: tabular-nums;
}

.row-index.top {
  color: var(--n-accentDeep);
  background: var(--n-accentDim);
  border-color: transparent;
}

.row-index.is-habit.top {
  color: var(--n-secondaryDeep);
  background: var(--n-secondaryDim);
}

.row-main {
  flex: 1 1 auto;
  min-width: 0;
}

.row-line {
  display: flex;
  align-items: center;
  gap: 7px;
}

.row-name {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1.2px;
  color: var(--n-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-badge {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  letter-spacing: 0.6px;
  color: var(--n-accentDeep);
  background: var(--n-accentDim);
}

.row-badge.is-habit {
  color: var(--n-secondaryDeep);
  background: var(--n-secondaryDim);
}

.row-mantra {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-grip {
  flex: 0 0 auto;
  font-size: 12px;
  letter-spacing: -2px;
  color: var(--n-textFaint);
  opacity: 0.55;
}

/* 系统目标「内功」：保留行，不可删除 */
.goal-row.is-inner {
  margin-top: 2px;
  border-style: dashed;
  background: linear-gradient(180deg, var(--n-surface), var(--n-accentDim));
}

.row-index.is-inner {
  font-size: 12px;
  letter-spacing: 0;
}

/* 系统心魔：与内功对称，固定排在心魔项最后 */
.goal-row.is-demon {
  margin-top: 2px;
  border-style: dashed;
  background: linear-gradient(180deg, var(--n-surface), var(--n-secondaryDim));
}

.row-index.is-habit.is-inner {
  color: var(--n-secondaryDeep, var(--n-secondary));
}

.row-lock {
  flex: 0 0 auto;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  border: 1px solid var(--n-border);
}

.list-foot {
  display: block;
  margin: 10px 0 8px;
  text-align: center;
  font-size: 12px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.8;
}

/* FAB 区 */
.fab-bar {
  flex: 0 0 auto;
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 12px);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, var(--n-surface) 55%);
}

/* 表单 */
.sheet-tall {
  height: 80vh;
  max-height: 80vh;
}
.type-row {
  display: flex;
  gap: 8px;
  margin: 6px 0 4px;
}

/* 类型提示：只留一行暖色文字，不抢内容 */
.type-hint {
  margin-top: 10px;
  padding: 0 2px;
}
.type-hint-text {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.7;
  letter-spacing: 0.6px;
  color: #7c5516;
}
.type-hint.is-habit .type-hint-text {
  color: var(--n-secondaryDeep);
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 8px;
  margin-bottom: 22px;
}

/* 快速选择：用底色填充提高辨识度，避免浅色背景上看不清 */
.chip-wrap .n-chip {
  /* background: var(--n-track); */
  border-color: var(--n-textFaint);
  color: var(--n-text);
  box-shadow: none;
}

.chip-wrap .n-chip.is-habit {
  border-color: var(--n-secondaryDim);
}

.chip-wrap .n-chip.is-active {
  background: var(--n-accentDim);
  border-color: var(--n-accentDeep);
  color: var(--n-accentDeep);
  box-shadow: none;
}

.n-sec-title {
  margin: 28px 4px 14px;
}

.edit-meta {
  display: block;
  margin: 16px 0 4px;
  text-align: center;
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}

.del-btn {
  margin-top: 10px;
}

/* 心魔区块：使用辅色，与目标的主色区分 */
.n-chip.is-habit {
  border-color: var(--n-secondaryDim);
}

.n-chip.is-habit.is-active {
  background: var(--n-secondaryDim);
  border-color: var(--n-secondaryDim);
  color: var(--n-secondaryDeep);
}
</style>
