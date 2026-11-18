<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    visible: boolean
    title: string
    desc: string
    /** 必须手动输入才能确认的词 */
    word?: string
  }>(),
  { word: '清除' }
)

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'confirm'): void
}>()

const input = ref('')
const focused = ref(false)
const canConfirm = computed(() => input.value.trim() === props.word)

watch(
  () => props.visible,
  (v) => {
    if (v) input.value = ''
  }
)

function close() {
  emit('update:visible', false)
}

function confirm() {
  if (!canConfirm.value) return
  emit('confirm')
  close()
}
</script>

<template>
  <view v-if="visible" class="cd-mask" @tap="close">
    <view class="cd-dialog" @tap.stop>
      <view class="cd-body">
        <text class="cd-title">{{ title }}</text>
        <text class="cd-desc">{{ desc }}</text>
        <view class="n-input cd-input" :class="{ 'is-focus': focused }">
          <input
            v-model="input"
            :placeholder="`请输入「${word}」`"
            placeholder-class="n-ph"
            @focus="focused = true"
            @blur="focused = false"
          />
        </view>
      </view>
      <view class="cd-actions">
        <view class="cd-btn" @tap="close">取消</view>
        <view class="cd-btn is-primary" :class="{ 'is-disabled': !canConfirm }" @tap="confirm">
          确认
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
/* 居中确认弹框，样式对齐系统提醒弹框 */
.cd-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 34px;
  background: rgba(58, 46, 32, 0.34);
}
.cd-dialog {
  width: 100%;
  max-width: 320px;
  overflow: hidden;
  border-radius: 18px;
  background: var(--n-surface);
  box-shadow: 0 26px 60px -32px var(--n-shadow);
}
.cd-body {
  padding: 22px 20px 18px;
}
.cd-title {
  display: block;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.8px;
  color: var(--n-text);
}
.cd-desc {
  display: block;
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.7;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
}
.cd-input {
  margin-top: 14px;
  border-color: var(--n-accentDim);
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}
.cd-input.is-focus {
  border-color: var(--n-accentDeep);
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 0 0 3px var(--n-accentDim);
}
.cd-actions {
  display: flex;
  border-top: 1px solid var(--n-border);
}
.cd-btn {
  flex: 1 1 0;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.cd-btn + .cd-btn {
  border-left: 1px solid var(--n-border);
}
.cd-btn.is-primary {
  color: var(--n-accentDeep);
  font-weight: 600;
}
.cd-btn.is-disabled {
  opacity: 0.4;
}
</style>
