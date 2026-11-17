<script setup lang="ts">
import { computed } from 'vue'
import { useGoalsStore } from '@/stores/goals'
import { useCultivationStore } from '@/stores/cultivation'
import { toast } from '@/utils/ui'

const emit = defineEmits<{
  (e: 'open-goals'): void
  (e: 'open-advanced'): void
}>()

const goals = useGoalsStore()
const cultivation = useCultivationStore()

const logged = false
const nickname = '未登录'

const goalSummary = computed(() =>
  goals.count ? `已添加 ${goals.count} 项` : '把想改的、想做的写下来'
)

function onProfile() {
  toast('登录功能开发中')
}

function soon(name: string) {
  toast(`「${name}」开发中`)
}
</script>

<template>
  <view class="pane">
    <view class="head">
      <text class="title">我的</text>
    </view>

    <view class="body">
      <!-- 上半部分：资料卡 -->
      <view class="profile n-card" @tap="onProfile">
        <view class="avatar">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8.4" r="3.6" />
            <path d="M5.4 19.4c.9-3.4 3.4-5.2 6.6-5.2s5.7 1.8 6.6 5.2" />
          </svg>
        </view>
        <view class="profile-main">
          <text class="nick">{{ nickname }}</text>
          <text class="profile-hint">{{ logged ? '查看个人资料' : '点击登录，同步你的修行' }}</text>
        </view>
        <text class="arrow">›</text>
      </view>

      <view class="stats">
        <view class="stat">
          <text class="stat-num">{{ cultivation.total }}</text>
          <text class="stat-label">累计修为</text>
        </view>
        <view class="stat-line" />
        <view class="stat">
          <text class="stat-num">{{ cultivation.realmName }}</text>
          <text class="stat-label">当前称号</text>
        </view>
        <view class="stat-line" />
        <view class="stat">
          <text class="stat-num">{{ cultivation.magic }}</text>
          <text class="stat-label">魔气值</text>
        </view>
      </view>

      <!-- 下半部分：功能 -->
      <text class="n-sec-title">功能</text>
      <view class="n-group">
        <view class="n-row" @tap="emit('open-goals')">
          <view class="n-row-icon">
            <svg viewBox="0 0 24 24">
              <path d="M5 4.6h14M5 9.4h9M5 14.2h11M5 19h7" />
            </svg>
          </view>
          <view class="n-row-main">
            <text class="n-row-title">目标管理</text>
            <text class="n-row-sub">{{ goalSummary }}</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="emit('open-advanced')">
          <view class="n-row-icon">
            <svg viewBox="0 0 24 24">
              <path d="M6 17.4 9.4 14M14.6 10 18 6.6" />
              <circle cx="12" cy="12" r="8.2" opacity=".55" />
              <circle cx="7.6" cy="16" r="1.5" />
              <circle cx="16.4" cy="7.4" r="1.5" />
            </svg>
          </view>
          <view class="n-row-main">
            <text class="n-row-title">进阶设置</text>
            <text class="n-row-sub">修改境界门槛与魔修阈值</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <text class="n-sec-title">其他</text>
      <view class="n-group">
        <view class="n-row" @tap="soon('关于项目')">
          <view class="n-row-main">
            <text class="n-row-title">关于项目</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="soon('版本更新')">
          <view class="n-row-main">
            <text class="n-row-title">版本更新</text>
            <text class="n-row-sub">v1.0.0</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <!-- 最底部 -->
      <view class="footer" @tap="soon('联系我们')">
        <text class="footer-text">联系我们</text>
        <text class="footer-mail">hi@yinian.app</text>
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
  background:
    radial-gradient(400px 300px at 88% 0%, var(--n-accentHair) 0%, transparent 70%),
    linear-gradient(180deg, var(--n-bg) 0%, var(--n-surface) 55%, var(--n-bg) 100%);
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
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 20px);
}

.profile {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 18px;
}
.avatar {
  flex: 0 0 auto;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 60%, var(--n-secondary) 140%);
  box-shadow: 0 0 0 3px var(--n-accentDim), 0 12px 22px -14px var(--n-shadow);
  color: var(--n-textOnAccent);
}
.avatar svg {
  width: 28px;
  height: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.profile-main {
  flex: 1 1 auto;
  min-width: 0;
}
.nick {
  display: block;
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 1.4px;
}
.profile-hint {
  display: block;
  margin-top: 5px;
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-accentDeep);
}
.arrow {
  flex: 0 0 auto;
  font-size: 18px;
  color: var(--n-textFaint);
}

.stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding: 14px 8px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--n-border);
}
.stat {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}
.stat-num {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.6px;
  color: var(--n-accentDeep);
}
.stat-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}
.stat-line {
  width: 1px;
  height: 22px;
  background: var(--n-border);
}

.footer {
  margin-top: 28px;
  padding: 16px 0 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.footer-text {
  font-size: 12px;
  letter-spacing: 1.6px;
  color: var(--n-textFaint);
}
.footer-mail {
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.7;
}
</style>
