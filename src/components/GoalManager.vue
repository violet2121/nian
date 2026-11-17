<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useGoalsStore } from '@/stores/goals'
import { LIMITS, templatesOf, type GoalItem, type GoalType } from '@/logic/goals'
import { formatDate, toast } from '@/utils/ui'

const emit = defineEmits<{ (e: 'back'): void }>()

const goals = useGoalsStore()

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
const editingCreatedAt = ref(0)
const form = reactive({
  type: 'goal' as GoalType,
  name: '',
  mantra: '',
  note: ''
})

const templateList = computed(() => templatesOf(form.type))

function resetForm() {
  editingId.value = ''
  editingCreatedAt.value = 0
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

function removeCurrent() {
  if (!editingId.value) return
  uni.showModal({
    title: '删除确认',
    content: '删除后该目标将从列表与首页移除，是否继续？',
    confirmText: '删除',
    cancelText: '取消',
    success: (res) => {
      if (res.confirm) {
        goals.remove(editingId.value)
        sheetOpen.value = false
        toast('已删除')
      }
    }
  })
}

/* ---------------- 导入导出 ---------------- */
const importOpen = ref(false)
const importText = ref('')

function onExport() {
  const json = goals.exportJson()
  uni.setClipboardData({
    data: json,
    success: () => toast(`已复制 ${goals.count} 项到剪贴板`),
    fail: () => toast('复制失败，请检查剪贴板权限')
  })
}

function doImport() {
  const res = goals.importJson(importText.value)
  if (res.error) {
    toast(res.error)
    return
  }
  importOpen.value = false
  importText.value = ''
  toast(res.skipped ? `导入 ${res.added} 项，跳过 ${res.skipped} 项重复` : `导入 ${res.added} 项`)
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <svg viewBox="0 0 24 24"><path d="M14.6 6 9 12l5.6 6" /></svg>
      </view>
      <text class="n-header-title">目标管理</text>
      <view class="head-actions">
        <text class="head-action" @tap="importOpen = true">导入</text>
        <text class="head-action" @tap="onExport">导出</text>
      </view>
    </view>

    <view class="n-body">
      <!-- 空状态引导 -->
      <view v-if="!goals.count" class="n-empty">
        <view class="empty-art">
          <svg viewBox="0 0 120 96">
            <ellipse cx="60" cy="82" rx="40" ry="6" fill="currentColor" opacity=".08" />
            <rect x="24" y="26" width="72" height="46" rx="12" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5" />
            <path d="M24 40h72" stroke="currentColor" stroke-width="1.4" opacity=".35" />
            <path d="M42 18h36" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".45" />
            <circle cx="60" cy="54" r="11" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7" />
            <path d="M60 49v10M55 54h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".8" />
          </svg>
        </view>
        <text class="n-empty-title">还没有任何目标</text>
        <text class="n-empty-desc">把想改掉的坏习惯、想养成的目标写下来</text>
        <text class="n-empty-desc">每完成一次，就在首页点一次 +1</text>
        <view class="empty-actions">
          <view class="n-btn empty-btn" @tap="openCreate('goal')">添加目标</view>
          <view class="n-btn-ghost empty-btn" @tap="openCreate('habit')">记录坏习惯</view>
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
        <view v-else class="goal-list">
          <view
            v-for="(it, i) in goals.goals"
            :key="it.id"
            class="goal-row"
            :class="{ dragging: isDragging('goal', it.id) }"
            :style="rowStyle('goal', i, it.id)"
            @touchstart="onTouchStart($event, 'goal', i, it)"
            @touchmove.stop="onTouchMove"
            @touchend="onTouchEnd"
            @touchcancel="onTouchEnd"
            @tap="openEdit(it)"
          >
            <view class="row-index" :class="{ top: i < 3 }">{{ i + 1 }}</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ it.name }}</text>
                <text v-if="i < 3" class="row-badge">首页</text>
              </view>
              <text class="row-mantra">{{ it.mantra || '尚未写下咒语' }}</text>
            </view>
            <text class="row-grip">⋮⋮</text>
          </view>
        </view>

        <!-- 坏习惯 -->
        <view class="sec-head">
          <text class="n-sec-title">坏习惯 · {{ goals.habits.length }}</text>
          <text class="sec-tip">长按拖动排序</text>
        </view>
        <view v-if="!goals.habits.length" class="sec-empty">
          <text class="sec-empty-text">还没有坏习惯</text>
          <text class="sec-empty-link" @tap="openCreate('habit')">+ 添加</text>
        </view>
        <view v-else class="goal-list">
          <view
            v-for="(it, i) in goals.habits"
            :key="it.id"
            class="goal-row"
            :class="{ dragging: isDragging('habit', it.id) }"
            :style="rowStyle('habit', i, it.id)"
            @touchstart="onTouchStart($event, 'habit', i, it)"
            @touchmove.stop="onTouchMove"
            @touchend="onTouchEnd"
            @touchcancel="onTouchEnd"
            @tap="openEdit(it)"
          >
            <view class="row-index is-habit" :class="{ top: i < 3 }">{{ i + 1 }}</view>
            <view class="row-main">
              <view class="row-line">
                <text class="row-name">{{ it.name }}</text>
                <text v-if="i < 3" class="row-badge is-habit">首页</text>
              </view>
              <text class="row-mantra">{{ it.mantra || '尚未写下咒语' }}</text>
            </view>
            <text class="row-grip">⋮⋮</text>
          </view>
        </view>

        <text class="list-foot">每类前 3 项会显示在首页圆圈按钮上</text>
      </template>
    </view>

    <!-- 新增按钮 -->
    <view v-if="goals.count" class="fab-bar">
      <view class="n-btn" @tap="openCreate('goal')">添加目标 / 坏习惯</view>
    </view>

    <!-- 新增 / 编辑 -->
    <view v-if="sheetOpen" class="n-mask" @tap="closeSheet">
      <view class="n-sheet" @tap.stop>
        <view class="n-sheet-head">
          <text class="n-sheet-title">{{ editingId ? '编辑' : '添加' }}</text>
          <text class="n-sheet-close" @tap="closeSheet">关闭</text>
        </view>

        <scroll-view scroll-y class="n-sheet-body">
          <!-- 类型 -->
          <view class="type-row">
            <view class="n-chip" :class="{ 'is-active': form.type === 'goal' }" @tap="switchType('goal')">目标 +1</view>
            <view class="n-chip" :class="{ 'is-active': form.type === 'habit' }" @tap="switchType('habit')">坏习惯 −1</view>
          </view>

          <!-- 模板 -->
          <text class="n-sec-title">快速选择</text>
          <view class="chip-wrap">
            <view
              v-for="t in templateList"
              :key="t.name"
              class="n-chip"
              :class="{ 'is-active': form.name === t.name }"
              @tap="useTemplate(t.name, t.mantra)"
            >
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
              <input
                v-model="form.name"
                :maxlength="LIMITS.name"
                placeholder="如：熬夜"
                placeholder-class="n-ph"
              />
            </view>
          </view>

          <!-- 咒语 -->
          <view class="n-field">
            <view class="n-field-head">
              <text class="n-label">咒语（一句鼓励）</text>
              <text class="n-count">{{ form.mantra.length }}/{{ LIMITS.mantra }}</text>
            </view>
            <view class="n-input">
              <input
                v-model="form.mantra"
                :maxlength="LIMITS.mantra"
                placeholder="如：早睡，是最好的修行"
                placeholder-class="n-ph"
              />
            </view>
          </view>

          <!-- 备注 -->
          <view class="n-field">
            <view class="n-field-head">
              <text class="n-label">备注</text>
              <text class="n-count">{{ form.note.length }}/{{ LIMITS.note }}</text>
            </view>
            <view class="n-textarea">
              <textarea
                v-model="form.note"
                :maxlength="LIMITS.note"
                placeholder="写下为什么要改掉它，或具体做法"
                placeholder-class="n-ph"
                :auto-height="true"
              />
            </view>
          </view>

          <text v-if="editingId" class="edit-meta">创建于 {{ formatDate(editingCreatedAt) }}</text>
        </scroll-view>

        <view class="n-sheet-foot">
          <view class="n-btn" @tap="saveForm">保存</view>
          <view v-if="editingId" class="n-btn-danger del-btn" @tap="removeCurrent">删除</view>
        </view>
      </view>
    </view>

    <!-- 导入 -->
    <view v-if="importOpen" class="n-mask" @tap="importOpen = false">
      <view class="n-sheet" @tap.stop>
        <view class="n-sheet-head">
          <text class="n-sheet-title">导入 JSON</text>
          <text class="n-sheet-close" @tap="importOpen = false">关闭</text>
        </view>
        <view class="n-sheet-body">
          <text class="import-tip">粘贴此前导出的 JSON 内容，重复 id 会自动跳过</text>
          <view class="n-textarea">
            <textarea
              v-model="importText"
              placeholder='{ "items": [ ... ] }'
              placeholder-class="n-ph"
              :auto-height="true"
            />
          </view>
        </view>
        <view class="n-sheet-foot">
          <view class="n-btn" @tap="doImport">开始导入</view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 74px;
  justify-content: flex-end;
}
.head-action {
  font-size: 12.5px;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}

/* 空状态 */
.empty-art {
  width: 120px;
  height: 96px;
  color: var(--n-accentDeep);
}
.empty-art svg {
  width: 100%;
  height: 100%;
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
  margin-top: 16px;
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
  font-size: 9px;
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

.list-foot {
  display: block;
  margin: 16px 0 4px;
  text-align: center;
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.8;
}

/* FAB 区 */
.fab-bar {
  flex: 0 0 auto;
  padding: 8px 18px calc(env(safe-area-inset-bottom, 0px) + 12px);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, var(--n-surface) 60%);
}

/* 表单 */
.type-row {
  display: flex;
  gap: 8px;
  margin: 6px 0 4px;
}
.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.n-sec-title {
  margin: 16px 4px 9px;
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

/* 导入 */
.import-tip {
  display: block;
  margin: 4px 0 10px;
  font-size: 11.5px;
  line-height: 1.7;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}
</style>
