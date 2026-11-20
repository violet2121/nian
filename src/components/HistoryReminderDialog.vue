<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  visible: boolean
  count: number
}>()

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'confirm'): void
}>()

const desc = computed(
  () => `当前已有 ${props.count} 条修炼记录。建议导出备份到文件，避免缓存异常时丢失。`
)

function close() {
  emit('update:visible', false)
}

function confirm() {
  emit('confirm')
  close()
}
</script>

<template>
  <view v-if="visible" class="cd-mask" @tap="close">
    <view class="cd-dialog" @tap.stop>
      <view class="cd-body">
        <text class="cd-title">记录较多，建议备份</text>
        <text class="cd-desc">{{ desc }}</text>
        <text class="cd-tip">导出文件按记录的首末时间命名，之后可在「修炼轨迹」中导入恢复。</text>
      </view>
      <view class="cd-actions">
        <view class="cd-btn" @tap="close">稍后</view>
        <view class="cd-btn is-primary" @tap="confirm">好的</view>
      </view>
    </view>
  </view>
</template>

<style scoped>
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
.cd-tip {
  display: block;
  margin-top: 8px;
  font-size: 11.5px;
  line-height: 1.6;
  letter-spacing: 0.3px;
  color: var(--n-textFaint);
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
</style>
