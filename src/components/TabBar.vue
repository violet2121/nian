<script setup lang="ts">
import { computed } from 'vue'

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
      <svg v-if="t.key === 'home'" viewBox="0 0 24 24">
        <path d="M4.5 10.4 12 4l7.5 6.4V19a1.4 1.4 0 0 1-1.4 1.4h-3.2v-5.1h-5.8v5.1H5.9A1.4 1.4 0 0 1 4.5 19z" />
      </svg>
      <svg v-else-if="t.key === 'box'" viewBox="0 0 24 24">
        <path d="M3.6 8.4 12 4l8.4 4.4v7.2L12 20l-8.4-4.4z" />
        <path d="M3.6 8.4 12 12.8l8.4-4.4M12 12.8V20" opacity=".6" />
      </svg>
      <svg v-else viewBox="0 0 24 24">
        <circle cx="12" cy="8.6" r="3.6" />
        <path d="M5.4 19.4c.9-3.4 3.4-5.2 6.6-5.2s5.7 1.8 6.6 5.2" />
      </svg>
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
.tab svg {
  width: 22px;
  height: 22px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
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
