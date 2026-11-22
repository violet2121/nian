<script setup lang="ts">
import { toast } from '@/utils/ui'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{
  (e: 'open-history'): void
  (e: 'open-report'): void
  (e: 'open-weekly'): void
  (e: 'open-quotes'): void
}>()

interface Tile {
  key: string
  name: string
  desc: string
  soon: boolean
  /** 卡片主色：敦煌矿物色（藤黄 / 石青 / 石绿 / 朱砂） */
  tone: 'gold' | 'cyan' | 'green' | 'red' | 'purple'
}

const tiles: Tile[] = [
  { key: 'history', name: '修炼轨迹', desc: '千里之行，始于足下。', soon: false, tone: 'green' },
  { key: 'weekly', name: '修行录', desc: '本周修行命书', soon: false, tone: 'cyan' },
  { key: 'report', name: '修仙月报', desc: '本月修行小结', soon: false, tone: 'red' },
  { key: 'quote', name: '心法', desc: '一念心法，随身提醒', soon: false, tone: 'gold' },

  // { key: 'badge', name: '徽章', desc: '修行印记', soon: true, tone: 'cyan' },
  { key: 'achieve', name: '境界', desc: '里程碑', soon: true, tone: 'purple' },
]

function soon() {
  toast('开发中，敬请期待')
}

function onTile(t: Tile) {
  if (t.soon) {
    soon()
    return
  }
  if (t.key === 'report') {
    emit('open-report')
    return
  }
  if (t.key === 'weekly') {
    emit('open-weekly')
    return
  }
  if (t.key === 'quote') {
    emit('open-quotes')
    return
  }
  emit('open-history')
}
</script>

<template>
  <view class="pane">
    <!-- 修仙元素线条背景 -->
    <view class="deco" aria-hidden="true">
      <view class="deco-item deco-orbit">
        <AppIcon name="deco-compass" :size="284" tone="accentDeep" />
      </view>

      <view class="deco-item deco-stars">
        <AppIcon name="deco-star" :size="132" tone="secondaryDeep" />
      </view>

      <view class="deco-item deco-cloud">
        <AppIcon name="deco-cloud" :w="176" :h="88" tone="secondaryDeep" />
      </view>

      <view class="deco-item deco-mountain">
        <AppIcon name="deco-mountain" :w="375" :h="150" tone="accentDeep" />
      </view>
    </view>

    <view class="head">
      <text class="title">百宝箱</text>
    </view>

    <view class="body">
      <view class="tiles">
        <view
          v-for="t in tiles"
          :key="t.key"
          class="tile n-card"
          :class="['tone-' + t.tone, { 'is-soon': t.soon }]"
          @tap="onTile(t)"
        >
          <text class="tile-name">{{ t.name }}</text>
          <text class="tile-desc">{{ t.desc }}</text>
          <text class="tile-tag" :class="{ 'is-enter': !t.soon }">
            {{ t.soon ? '敬请期待' : '进入' }}
          </text>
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
/* 修仙元素线条背景：星图、云纹、山影、罗盘环 */
.deco {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
}
.deco-item {
  position: absolute;
  display: block;
}
.deco-orbit {
  top: -74px;
  right: -92px;
  width: 284px;
  height: 284px;
  color: var(--n-accentDeep);
  opacity: 0.16;
}
.deco-stars {
  top: 58%;
  left: -18px;
  width: 132px;
  height: 132px;
  color: var(--n-secondaryDeep);
  opacity: 0.2;
}
.deco-cloud {
  top: 60%;
  right: -44px;
  left: auto;
  width: 176px;
  height: 88px;
  color: var(--n-secondaryDeep);
  opacity: 0.16;
}
.deco-mountain {
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 150px;
  color: var(--n-accentDeep);
  opacity: 0.12;
}
.head,
.body {
  position: relative;
  z-index: 1;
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
/* 功能卡片：一行两张 */
.tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
}
.tile {
  width: calc(50% - 6px);
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 10px 18px;
}
.tile:active {
  opacity: 0.75;
}
/* 开发中的模块只降低透明度，保留卡片配色 */
.tile.is-soon {
  opacity: 0.32;
}
/* 卡片配色：每张一种敦煌矿物色，同色系浅→淡渐变 */
.tile.tone-gold {
  /* 藤黄 · 土金 */
  background: linear-gradient(160deg, #f7e2b8 0%, #fcf1da 62%, #fdf9ef 100%);
  border-color: rgba(214, 168, 92, 0.38);
}
.tile.tone-cyan {
  /* 石青 */
  background: linear-gradient(160deg, #d6e7ed 0%, #ebf4f7 62%, #f8fcfd 100%);
  border-color: rgba(111, 152, 168, 0.32);
}
.tile.tone-green {
  /* 石绿 */
  background: linear-gradient(160deg, #d9e9dc 0%, #edf6ef 62%, #f9fcf9 100%);
  border-color: rgba(120, 158, 128, 0.32);
}
.tile.tone-red {
  /* 朱砂 */
  background: linear-gradient(160deg, #f5d9d1 0%, #fbece7 62%, #fdf7f4 100%);
  border-color: rgba(190, 118, 104, 0.3);
}
.tile.tone-purple {
  /* 紫色 */
  background: linear-gradient(160deg, #b0a5e4 0%, #d9c5f4 32%, #e9d5f4 80%);
  border-color: rgba(116, 69, 184, 0.3);
}
.tile.tone-cyan .tile-desc,
.tile.tone-green .tile-desc,
.tile.tone-red .tile-desc {
  color: rgba(120, 108, 96, 0.9);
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
.tile-tag {
  margin-top: 12px;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--n-border);
  color: var(--n-textFaint);
  font-size: 9.5px;
  letter-spacing: 1px;
}
.tile-tag.is-enter {
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
}
</style>
