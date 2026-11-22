<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const APP_VERSION = '1.0.0'

interface Feature {
  icon: string
  title: string
  sub: string
}

const features: Feature[] = [
  {
    icon: 'dial',
    title: '微习惯 · 最小启动',
    sub: '把目标拆到小得不可能失败，开始就赢了一半'
  },
  {
    icon: 'sparkle',
    title: '趣味成就',
    sub: '每一次坚持都化作修为与称号，自律变成一场修行'
  },
  {
    icon: 'list',
    title: '习惯跟踪',
    sub: '记录每天的修行点滴，看见自己慢慢变好的轨迹'
  },
  {
    icon: 'shield',
    title: '数据安心',
    sub: '数据保存在本机，可随时备份、迁移，换肤随需而变'
  }
]
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">关于项目</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <!-- 品牌 hero -->
      <view class="hero n-card">
        <view class="hero-mark">
          <AppIcon name="taiji" :w="44" :h="64" tone="accentDeep" />
        </view>
        <text class="hero-name">一念习惯</text>
        <text class="hero-slogan">一念起，万念生；一念止，习惯成。</text>
      </view>

      <!-- 简介 -->
      <view class="intro n-card">
        <text class="intro-p">
          一念习惯是一款微习惯打卡工具，帮你以最不费力的方式，改掉坏习惯、养成积极习惯。
        </text>
        <text class="intro-p">
          我们不追求「一次到位」的意志力爆发，而是把改变拆成小到不可能失败的一步，配合趣味成就与习惯跟踪，让坚持不再靠硬撑。
        </text>
      </view>

      <!-- 核心特色 -->
      <text class="n-sec-title mt-4">核心特色</text>
      <view class="n-group">
        <view v-for="f in features" :key="f.title" class="n-row">
          <view class="n-row-icon">
            <AppIcon :name="f.icon" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">{{ f.title }}</text>
            <text class="n-row-sub">{{ f.sub }}</text>
          </view>
        </view>
      </view>

      <!-- 版本 / 版权 -->
      <view class="meta n-card">
        <view class="meta-row">
          <text class="meta-label">版本</text>
          <text class="meta-value">v{{ APP_VERSION }}</text>
        </view>
        <view class="meta-row">
          <text class="meta-label">理念</text>
          <text class="meta-value">修仙式自律 · 微习惯</text>
        </view>
      </view>
      <view class="foot">
        <text class="foot-text">© 2026 一念习惯 · 愿你在一念之间，遇见更好的自己</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 30px 20px 24px;
}
.hero-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accentDim));
  box-shadow: 0 0 0 4px var(--n-accentHair), 0 14px 26px -16px var(--n-shadow);
}
.hero-name {
  margin-top: 14px;
  font-size: 21px;
  font-weight: 600;
  letter-spacing: 4px;
  font-family: var(--n-fontDisplay);
}
.hero-slogan {
  margin-top: 9px;
  font-size: 12px;
  letter-spacing: 1.2px;
  color: var(--n-textFaint);
}

.intro {
  margin-top: 14px;
  padding: 18px 18px;
}
.intro-p {
  display: block;
  font-size: 13px;
  line-height: 1.9;
  letter-spacing: 0.6px;
  color: var(--n-textDim);
}
.intro-p + .intro-p {
  margin-top: 10px;
}

.meta {
  margin-top: 18px;
  padding: 4px 18px;
}
.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 0;
}
.meta-row + .meta-row {
  border-top: 1px solid var(--n-border);
}
.meta-label {
  font-size: 12px;
  letter-spacing: 1.2px;
  color: var(--n-textFaint);
}
.meta-value {
  font-size: 13px;
  letter-spacing: 0.6px;
  color: var(--n-text);
}

.foot {
  margin: 20px 0 8px;
  text-align: center;
}
.foot-text {
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.85;
}
</style>
