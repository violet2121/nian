<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useQuotesStore, HOME_LIMIT_MAX, HOME_LIMIT_MIN } from '@/stores/quotes'
import {
  colorOf,
  DEFAULT_COLOR,
  QUOTE_COLORS,
  QUOTE_LIMITS,
  type Quote
} from '@/logic/quotes'
import { confirmModal, toast } from '@/utils/ui'
import { useBackGuard } from '@/utils/back-guard'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const quotes = useQuotesStore()
quotes.restore()

/* ---------------- 首页轮播条数 ---------------- */
const limitText = ref(String(quotes.homeLimit))
watch(
  () => quotes.homeLimit,
  (v) => {
    limitText.value = String(v)
  }
)

function stepLimit(delta: number) {
  quotes.setHomeLimit(quotes.homeLimit + delta)
}

function onLimitInput(e: any) {
  const raw = String(e.detail.value).replace(/[^\d]/g, '').slice(0, 2)
  limitText.value = raw
  if (raw) quotes.setHomeLimit(Number(raw))
}

function onLimitBlur() {
  quotes.setHomeLimit(Number(limitText.value) || quotes.homeLimit)
  limitText.value = String(quotes.homeLimit)
}

/* ---------------- 拖动排序 ---------------- */
/** 行高 66 + 间距 8 */
const STEP = 74

interface DragState {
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

function onTouchStart(e: any, index: number, item: Quote) {
  if (manage.value) return
  pressStartY = e.touches[0].clientY
  clearPress()
  pressTimer = setTimeout(() => {
    pressTimer = null
    drag.value = { from: index, to: index, startY: pressStartY, offset: 0, id: item.id }
  }, 330)
}

function onTouchMove(e: any) {
  if (!drag.value) return
  const y = e.touches[0].clientY
  const dy = y - drag.value.startY
  drag.value.offset = dy
  const to = Math.max(0, Math.min(quotes.items.length - 1, drag.value.from + Math.round(dy / STEP)))
  drag.value.to = to
}

function onTouchEnd() {
  clearPress()
  if (!drag.value) return
  const { from, to } = drag.value
  quotes.move(from, to)
  drag.value = null
  suppressTap = true
  setTimeout(() => (suppressTap = false), 260)
}

function rowStyle(index: number, id: string) {
  if (!drag.value) return {}
  if (drag.value.id === id) {
    return { transform: `translateY(${drag.value.offset}px)`, transition: 'none', zIndex: 6 }
  }
  const { from, to } = drag.value
  if (from < to && index > from && index <= to) return { transform: `translateY(-${STEP}px)` }
  if (from > to && index >= to && index < from) return { transform: `translateY(${STEP}px)` }
  return {}
}

function isDragging(id: string) {
  return !!drag.value && drag.value.id === id
}

/* ---------------- 批量管理 ---------------- */
const manage = ref(false)
const selected = ref<string[]>([])

const allSelected = computed(() => quotes.items.length > 0 && selected.value.length === quotes.items.length)

function toggleManage() {
  manage.value = !manage.value
  selected.value = []
}

function toggleSelect(id: string) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter((i) => i !== id)
    : [...selected.value, id]
}

function toggleAll() {
  selected.value = allSelected.value ? [] : quotes.items.map((q) => q.id)
}

async function removeSelected() {
  if (!selected.value.length) {
    toast('请先选择要删除的心法')
    return
  }
  const ok = await confirmModal({
    title: '删除心法',
    content: `确定删除选中的 ${selected.value.length} 条心法吗？删除后不可恢复。`,
    confirmText: '删除'
  })
  if (!ok) return
  quotes.removeMany(selected.value)
  selected.value = []
  toast('已删除')
}

/* ---------------- 新增 / 编辑 ---------------- */
const sheetOpen = ref(false)

/* 返回键优先关闭新增/编辑弹层 */
useBackGuard(
  () => sheetOpen.value,
  () => {
    sheetOpen.value = false
  }
)
const editingId = ref('')
const form = reactive({ text: '', color: DEFAULT_COLOR })

function openCreate() {
  editingId.value = ''
  form.text = ''
  form.color = DEFAULT_COLOR
  sheetOpen.value = true
}

function openEdit(item: Quote) {
  if (suppressTap || manage.value) return
  editingId.value = item.id
  form.text = item.text
  form.color = item.color
  sheetOpen.value = true
}

function closeSheet() {
  sheetOpen.value = false
}

function saveForm() {
  const text = form.text.trim()
  if (!text) {
    toast('先写一句心法吧')
    return
  }
  if (editingId.value) {
    quotes.update(editingId.value, { text, color: form.color })
    toast('已修改')
  } else {
    quotes.add(text, form.color)
    toast('已添加')
  }
  sheetOpen.value = false
}

async function removeCurrent() {
  if (!editingId.value) return
  const ok = await confirmModal({
    title: '删除心法',
    content: '确定删除这条心法吗？',
    confirmText: '删除'
  })
  if (!ok) return
  quotes.remove(editingId.value)
  sheetOpen.value = false
  toast('已删除')
}

async function restoreDefaults() {
  const ok = await confirmModal({
    title: '恢复内置心法',
    content: '会清空当前所有自定义心法，并恢复默认语句，确定继续吗？',
    confirmText: '恢复'
  })
  if (!ok) return
  quotes.resetToDefaults()
  toast('已恢复内置心法')
}
</script>

<template>
  <view class="n-page book-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">心法</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <!-- 操作行：标题栏不放按钮，避免被小程序胶囊遮挡 -->
      <view class="book-tools">
        <text class="book-tools-hint">{{ manage ? `已选 ${selected.length} 句` : '长按可拖动排序' }}</text>
        <text v-if="quotes.count" class="manage-btn" @tap="toggleManage">{{ manage ? '完成' : '管理' }}</text>
      </view>

      <!-- 首页轮播条数：默认 5，1~10 条 -->
      <view v-if="manage" class="home-row">
        <text class="home-label">首页显示</text>
        <view class="stepper">
          <text
            class="step-btn minus"
            :class="{ off: quotes.homeLimit <= HOME_LIMIT_MIN }"
            @tap="stepLimit(-1)"
          >−</text>
          <input
            class="step-input"
            type="number"
            :value="limitText"
            @input="onLimitInput"
            @blur="onLimitBlur"
          />
          <text
            class="step-btn plus"
            :class="{ off: quotes.homeLimit >= HOME_LIMIT_MAX }"
            @tap="stepLimit(1)"
          >+</text>
        </view>
        <text class="home-unit">条</text>
      </view>

      <view class="book">
        <!-- 仿古书的书脊与页眉 -->
        <view class="book-spine" aria-hidden="true" />
        <view class="book-head">
          <text class="book-title">一 念 心 法</text>
          <text class="book-sub">上下滚动播放 · 点按可编辑</text>
        </view>

        <view v-if="!quotes.count" class="book-empty">
          <text class="book-empty-text">书页空白，尚未落笔</text>
          <text class="book-empty-link" @tap="restoreDefaults">恢复内置心法</text>
        </view>

        <view v-else class="book-list">
          <view
            v-for="(it, i) in quotes.items"
            :key="it.id"
            class="quote-row"
            :class="{ dragging: isDragging(it.id), picked: manage && selected.includes(it.id) }"
            :style="rowStyle(i, it.id)"
            @touchstart="onTouchStart($event, i, it)"
            @touchmove.stop="onTouchMove"
            @touchend="onTouchEnd"
            @touchcancel="onTouchEnd"
            @tap="manage ? toggleSelect(it.id) : openEdit(it)"
          >
            <view v-if="manage" class="pick" :class="{ on: selected.includes(it.id) }">
              <text v-if="selected.includes(it.id)" class="pick-tick">✓</text>
            </view>
            <view v-else class="row-seal" :style="{ background: colorOf(it.color) }">{{ i + 1 }}</view>
            <text class="quote-text" :style="{ color: colorOf(it.color) }">{{ it.text }}</text>
            <text v-if="!manage" class="row-grip">⋮⋮</text>
          </view>
        </view>

        <view class="book-foot">
          <text class="book-foot-text">共 {{ quotes.count }} 句 · 长按拖动排序</text>
        </view>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="bar">
      <template v-if="manage">
        <view class="bar-btn ghost" @tap="toggleAll">{{ allSelected ? '取消全选' : '全选' }}</view>
        <view class="bar-btn danger" :class="{ off: !selected.length }" @tap="removeSelected">
          删除所选{{ selected.length ? ` (${selected.length})` : '' }}
        </view>
      </template>
      <view v-else class="bar-btn primary" @tap="openCreate">添一句心法</view>
    </view>

    <!-- 新增 / 编辑 -->
    <view v-if="sheetOpen" class="n-mask" @tap="closeSheet">
      <view class="n-sheet sheet-tall" @tap.stop>
        <view class="n-sheet-head">
          <text class="n-sheet-title">{{ editingId ? '编辑心法' : '添加心法' }}</text>
          <text class="n-sheet-close" @tap="closeSheet">关闭</text>
        </view>
        <!-- 小程序端：enhanced + show-scrollbar 才能真正隐藏纵向滚动条 -->
        <scroll-view scroll-y enhanced :show-scrollbar="false" class="n-sheet-body">
          <view class="form-row">
            <text class="form-label">正文</text>
            <text class="form-count">{{ form.text.length }}/{{ QUOTE_LIMITS.text }}</text>
          </view>
          <textarea
            v-model="form.text"
            class="n-input quote-input"
            :maxlength="QUOTE_LIMITS.text"
            placeholder="点击这里录入心法"
            placeholder-class="n-ph-soft"
          />

          <view class="form-row mt-5">
            <text class="form-label">颜色</text>
            <text class="form-count">{{ QUOTE_COLORS.length }} 色</text>
          </view>
          <view class="color-row">
            <view
              v-for="c in QUOTE_COLORS"
              :key="c.key"
              class="color-dot"
              :class="{ on: form.color === c.key }"
              :style="
                form.color === c.key
                  ? { background: c.hex, boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${c.hex}` }
                  : { background: c.hex }
              "
              @tap="form.color = c.key"
            />
          </view>
          <text class="color-name">{{ QUOTE_COLORS.find((c) => c.key === form.color)?.label }}</text>

          <view class="preview" :style="{ color: colorOf(form.color) }">
            {{ form.text || '预览：心魔念起时，先做最简单的修行。' }}
          </view>

          <view v-if="editingId" class="sheet-del" @tap="removeCurrent">删除这条心法</view>
        </scroll-view>
        <view class="n-sheet-foot">
          <view class="n-btn" @tap="saveForm">保存</view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
/* 宣纸底色：整体偏暖，和主界面区分出「书页」感 */
.book-page {
  background: linear-gradient(180deg, #f7f0df 0%, #fbf6ea 58%, #f3ecda 100%);
}
.head-hold {
  min-width: 34px;
}
.book-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 8px;
}
.book-tools-hint {
  font-size: 10px;
  letter-spacing: 1px;
  color: rgba(150, 128, 100, 0.85);
}
.manage-btn {
  font-size: 12.5px;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}

/* 首页显示条数 */
.home-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 2px 4px 10px;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px dashed rgba(190, 160, 110, 0.5);
}
.home-label,
.home-unit {
  font-size: 12px;
  letter-spacing: 1px;
  color: rgba(140, 118, 90, 0.95);
}
.stepper {
  display: flex;
  align-items: center;
  gap: 6px;
}
.step-btn {
  width: 22px;
  height: 22px;
  line-height: 20px;
  text-align: center;
  font-size: 18px;
  font-weight: 800;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 2px 6px -4px rgba(120, 90, 50, 0.6);
}
.step-btn.minus {
  color: #c0503c;
}
.step-btn.plus {
  color: #4e7a5f;
}
.step-btn.off {
  opacity: 0.3;
}
.step-input {
  width: 34px;
  height: 24px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  color: #7a5a3f;
  border-radius: 8px;
  background: #fffaf0;
  border: 1px solid rgba(190, 160, 110, 0.45);
}

.book {
  position: relative;
  margin: 6px 2px 0;
  padding: 18px 16px 14px 26px;
  border-radius: 6px;
  background: linear-gradient(180deg, #fdf8ec 0%, #f9f1df 100%);
  border: 1px solid rgba(190, 160, 110, 0.45);
  box-shadow:
    inset 0 0 0 4px rgba(255, 255, 255, 0.55),
    inset 0 0 26px rgba(190, 160, 110, 0.14),
    0 14px 30px -26px rgba(120, 90, 50, 0.5);
}
/* 书脊：左侧一条朱线 */
.book-spine {
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 12px;
  width: 2px;
  border-radius: 2px;
  background: linear-gradient(180deg, rgba(180, 70, 47, 0.5), rgba(180, 70, 47, 0.18));
}
.book-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 0 12px;
  border-bottom: 1px dashed rgba(180, 150, 100, 0.4);
}
.book-title {
  font-family: 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 15px;
  letter-spacing: 4px;
  color: #7a5a3f;
}
.book-sub {
  margin-top: 5px;
  font-size: 10px;
  letter-spacing: 1px;
  color: rgba(150, 128, 100, 0.85);
}

.book-list {
  padding-top: 10px;
}
.quote-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 66px;
  margin-bottom: 8px;
  padding: 10px 12px 10px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.58);
  border: 1px solid rgba(190, 160, 110, 0.28);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.quote-row.dragging {
  box-shadow: 0 12px 26px -18px rgba(120, 90, 50, 0.8);
}
.quote-row.picked {
  border-color: rgba(180, 70, 47, 0.55);
  background: rgba(250, 238, 226, 0.9);
}
.row-seal {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10.5px;
  color: #fff8ec;
  opacity: 0.86;
}
.quote-text {
  flex: 1 1 auto;
  min-width: 0;
  font-family: 'Songti SC', 'STSong', 'SimSun', serif;
  font-size: 13.5px;
  line-height: 1.55;
  letter-spacing: 0.6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.row-grip {
  flex: 0 0 auto;
  font-size: 12px;
  letter-spacing: -1px;
  color: rgba(150, 128, 100, 0.6);
}
.pick {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid rgba(150, 128, 100, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
}
.pick.on {
  border-color: #b4462f;
  background: #b4462f;
}
.pick-tick {
  font-size: 12px;
  line-height: 1;
  color: #fff8ec;
}

.book-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 42px 0 34px;
}
.book-empty-text {
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 13px;
  letter-spacing: 2px;
  color: rgba(150, 128, 100, 0.9);
}
.book-empty-link {
  font-size: 11.5px;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}

.book-foot {
  padding-top: 8px;
  border-top: 1px dashed rgba(180, 150, 100, 0.4);
  text-align: center;
}
.book-foot-text {
  font-size: 10px;
  letter-spacing: 1px;
  color: rgba(150, 128, 100, 0.8);
}

/* 底部操作栏 */
.bar {
  flex: 0 0 auto;
  display: flex;
  gap: 10px;
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 20px);
  background: linear-gradient(180deg, rgba(247, 240, 223, 0) 0%, #f5eedc 55%);
}
.bar-btn {
  flex: 1 1 0;
  height: 44px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13.5px;
  letter-spacing: 1.6px;
}
.bar-btn.primary {
  background: linear-gradient(135deg, var(--n-accent), var(--n-secondary));
  color: var(--n-textOnAccent);
  box-shadow: 0 12px 24px -16px var(--n-shadow);
}
.bar-btn.ghost {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(190, 160, 110, 0.4);
  color: #7a5a3f;
}
.bar-btn.danger {
  background: rgba(180, 70, 47, 0.92);
  color: #fff8ec;
}
.bar-btn.danger.off {
  opacity: 0.42;
}
.bar-btn:active {
  opacity: 0.8;
}

/* 表单 */
.sheet-tall {
  height: 80vh;
  max-height: 80vh;
}
.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 8px;
}
.form-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--n-text);
}
.form-count {
  font-size: 10.5px;
  color: var(--n-textFaint);
}
.quote-input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  height: 96px;
  line-height: 1.7;
  font-family: 'Songti SC', 'STSong', serif;
}
.quote-input :deep(textarea),
.quote-input :deep(.uni-textarea-textarea) {
  width: 100%;
  box-sizing: border-box;
}
.mt-5 {
  margin-top: 22px;
}
.color-row {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  padding: 6px;
}
.color-dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.7);
}
.color-dot.on {
  transform: scale(1.06);
}
.color-name {
  display: block;
  margin-top: 8px;
  font-size: 10.5px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}
.preview {
  box-sizing: border-box;
  width: 100%;
  margin-top: 20px;
  padding: 14px 16px;
  border-radius: 8px;
  font-family: 'Songti SC', 'STSong', serif;
  font-size: 13px;
  line-height: 1.7;
  letter-spacing: 0.6px;
  background: #fdf8ec;
  border: 1px dashed rgba(190, 160, 110, 0.45);
}
.sheet-del {
  margin: 26px 0 6px;
  text-align: center;
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-dangerDim);
}
</style>
