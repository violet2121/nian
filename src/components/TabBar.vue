<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

type TabKey = 'home' | 'box' | 'mine'

const props = defineProps<{ modelValue: TabKey }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: TabKey): void }>()

const tabs: { key: TabKey; label: string }[] = [
  { key: 'home', label: '首页' },
  { key: 'box', label: '百宝箱' },
  { key: 'mine', label: '我的' }
]

const active = computed(() => props.modelValue)

function pick(key: TabKey) {
  if (key !== props.modelValue) emit('update:modelValue', key)
}
</script>

<template>
  <view class="tabs">
    <view
      v-for="t in tabs"
      :key="t.key"
      class="tab"
      :class="{ active: active === t.key }"
      @tap="pick(t.key)"
    >
      <AppIcon
        :name="'tab-' + t.key"
        :size="22"
        :tone="active === t.key ? 'accentDeep' : 'textFaint'"
      />
      <text class="label">{{ t.label }}</text>
      <view class="dot" />
    </view>
  </view>
</template>

<style scoped>
.tabs {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 8px 18px calc(env(safe-area-inset-bottom, 0px) + 10px);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, var(--n-surface) 55%);
  border-top: 1px solid var(--n-border);
  position: relative;
  z-index: 10;
}
.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  color: var(--n-textFaint);
  font-size: 10.5px;
  letter-spacing: 1.6px;
  transition: color 0.22s ease;
}
.tab.active {
  color: var(--n-accentDeep);
}
.dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--n-accent);
  opacity: 0;
  transform: scale(0.4);
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.tab.active .dot {
  opacity: 1;
  transform: scale(1);
}
</style>
