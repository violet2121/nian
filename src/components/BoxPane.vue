<script setup lang="ts">
import { toast } from '@/utils/ui'

const tiles = [
  { name: '徽章', desc: '修行印记' },
  { name: '成就', desc: '里程碑' },
  { name: '语录', desc: '一念之得' }
]

function soon() {
  toast('开发中，敬请期待')
}
</script>

<template>
  <view class="pane">
    <view class="head">
      <text class="title">百宝箱</text>
    </view>

    <view class="body">
      <view class="hero n-card">
        <view class="hero-icon">
          <svg viewBox="0 0 24 24">
            <path d="M3.6 8.4 12 4l8.4 4.4v7.2L12 20l-8.4-4.4z" />
            <path d="M3.6 8.4 12 12.8l8.4-4.4M12 12.8V20" opacity=".6" />
          </svg>
        </view>
        <text class="hero-title">正在装填</text>
        <text class="hero-desc">未来的徽章、成就与修行语录</text>
        <text class="hero-desc">都会收进这只百宝箱</text>
      </view>

      <view class="tiles">
        <view v-for="t in tiles" :key="t.name" class="tile n-card" @tap="soon">
          <text class="tile-name">{{ t.name }}</text>
          <text class="tile-desc">{{ t.desc }}</text>
          <text class="tile-soon">开发中</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.pane {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: var(--n-fontFamily);
  color: var(--n-text);
  background: linear-gradient(180deg, var(--n-bg) 0%, var(--n-surface) 55%, var(--n-bg) 100%);
}
.head {
  flex: 0 0 auto;
  padding: calc(var(--status-bar-height, 0px) + 24px) 22px 8px;
}
.title {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 3px;
}
.body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 18px 24px;
}
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 34px 22px 30px;
}
.hero-icon {
  width: 66px;
  height: 66px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 60%, var(--n-secondary) 140%);
  color: var(--n-textOnAccent);
  box-shadow: 0 14px 26px -16px var(--n-shadow);
}
.hero-icon svg {
  width: 30px;
  height: 30px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.hero-title {
  margin-top: 16px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
}
.hero-desc {
  margin-top: 9px;
  font-size: 12px;
  line-height: 1.9;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  white-space: pre-line;
}
.tiles {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}
.tile {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18px 8px 16px;
  opacity: 0.72;
}
.tile-name {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 2px;
}
.tile-desc {
  margin-top: 5px;
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
.tile-soon {
  margin-top: 10px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
  font-size: 9.5px;
  letter-spacing: 1px;
}
</style>
