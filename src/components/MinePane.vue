<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGoalsStore } from '@/stores/goals'
import { useCultivationStore } from '@/stores/cultivation'
import { useAuthStore } from '@/stores/auth'
import { requestUpdate } from '@/logic/update'
import { toast } from '@/utils/ui'
import { useBackGuard } from '@/utils/back-guard'
import { CONTACT_EMAIL } from '@/config'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{
  (e: 'open-goals'): void
  (e: 'open-advanced'): void
  (e: 'open-settings'): void
  (e: 'open-login'): void
  (e: 'open-profile'): void
  (e: 'open-about'): void
  (e: 'open-feedback'): void
}>()

const goals = useGoalsStore()
const cultivation = useCultivationStore()
const auth = useAuthStore()

/** 加载失败的头像地址，失败时回退到默认图标 */
const badAvatar = ref('')
const showAvatar = computed(() => !!auth.avatarUrl && auth.avatarUrl !== badAvatar.value)

/** 联系我们：群二维码弹层 + 全屏查看 */
const contactOpen = ref(false)
const qrViewerOpen = ref(false)

/* 返回键优先关闭二维码 / 全屏查看 */
useBackGuard(
  () => contactOpen.value || qrViewerOpen.value,
  () => {
    qrViewerOpen.value = false
    contactOpen.value = false
  }
)

function copyEmail() {
  uni.setClipboardData({
    data: CONTACT_EMAIL,
    success: () => {
      // 小程序复制后系统会自动提示，这里只给 H5/App 补一条
      // #ifndef MP-WEIXIN
      toast('邮箱已复制')
      // #endif
    }
  })
}

// #ifdef APP-PLUS
/** App 端长按二维码保存到系统相册（小程序的 show-menu-by-longpress 在 App 无效） */
function saveQrCode() {
  uni.getImageInfo({
    src: '/static/pic/wx-code.png',
    success: (info) => {
      uni.saveImageToPhotosAlbum({
        filePath: info.path,
        success: () => toast('二维码已保存到相册'),
        fail: (err: any) => {
          const msg = String(err?.errMsg || '')
          if (/auth|denied|permission/i.test(msg)) {
            toast('请在系统设置中允许访问相册')
            return
          }
          toast('保存失败，请重试')
        }
      })
    },
    fail: () => toast('保存失败，请重试')
  })
}
// #endif

const goalSummary = computed(() =>
  goals.count ? `已添加 ${goals.count} 项` : '把想改的、想做的写下来'
)

function onProfile() {
  if (auth.loggedIn) emit('open-profile')
  else emit('open-login')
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
          <image v-if="showAvatar" class="avatar-img" :src="auth.avatarUrl" mode="aspectFill" @error="badAvatar = auth.avatarUrl" />
          <AppIcon v-else name="user-avatar" :size="28" tone="textOnAccent" />
        </view>
        <view class="profile-main">
          <text class="nick">{{ auth.displayName }}</text>
          <text class="profile-hint">{{ auth.loggedIn ? '查看个人资料' : '点击登录，同步你的修行' }}</text>
        </view>
        <text class="arrow">›</text>
      </view>

      <view class="stats">
        <view class="stat">
          <text class="stat-num">{{ cultivation.viewTotal }}</text>
          <text class="stat-label">累计修为</text>
        </view>
        <view class="stat-line" />
        <view class="stat">
          <text class="stat-num">{{ cultivation.realmName }}</text>
          <text class="stat-label">当前称号</text>
        </view>
        <view class="stat-line" />
        <view class="stat">
          <text class="stat-num">{{ cultivation.viewMagic }}</text>
          <text class="stat-label">魔气值</text>
        </view>
      </view>

      <!-- 下半部分：功能 -->
      <view class="n-group mt-4">
        <view class="n-row" @tap="emit('open-goals')">
          <view class="n-row-icon">
            <AppIcon name="list" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">目标管理</text>
            <text class="n-row-sub">{{ goalSummary }}</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="emit('open-advanced')">
          <view class="n-row-icon">
            <AppIcon name="dial" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">进阶设置</text>
            <text class="n-row-sub">修改境界门槛与魔修阈值</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view class="n-group mt-4">
        <view class="n-row" @tap="emit('open-settings')">
          <view class="n-row-icon">
            <AppIcon name="gear" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">设置</text>
            <text class="n-row-sub">演示模式 · 数据管理</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="emit('open-about')">
          <view class="n-row-icon">
            <AppIcon name="info" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">关于项目</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <!-- #ifndef H5 -->
        <!-- <view class="n-row" @tap="requestUpdate">
          <view class="n-row-icon">
            <AppIcon name="update" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">版本更新</text>
            <text class="n-row-sub">v1.0.0</text>
          </view>
          <text class="n-arrow">›</text>
        </view> -->
        <!-- #endif -->
        <view class="n-row" @tap="contactOpen = true">
          <view class="n-row-icon">
            <AppIcon name="mail" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">联系我们</text>
            <text class="n-row-sub">微信群{{ CONTACT_EMAIL ? ' · ' + CONTACT_EMAIL : '' }}</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>
    </view>

    <!-- 联系我们：微信群二维码（居中弹框） -->
    <view v-if="contactOpen" class="contact-mask" @tap="contactOpen = false">
      <view class="contact-dialog" @tap.stop>
        <view class="contact-head">
          <text class="contact-title">联系我们</text>
          <text class="contact-close" @tap="contactOpen = false">关闭</text>
        </view>
        <view class="qr-wrap">
          <!-- #ifdef APP-PLUS -->
          <image class="qr-img" src="/static/pic/wx-code.png" mode="widthFix" @tap="qrViewerOpen = true"
            @longpress="saveQrCode" />
          <!-- #endif -->
          <!-- #ifdef MP-WEIXIN -->
          <image class="qr-img" src="/static/pic/wx-code.png" mode="widthFix" show-menu-by-longpress
            @tap="qrViewerOpen = true" />
          <!-- #endif -->
          <!-- #ifdef H5 -->
          <image class="qr-img" src="/static/pic/wx-code.png" mode="widthFix" @tap="qrViewerOpen = true" />
          <!-- #endif -->
        </view>
        <text class="qr-tip">扫码加入「一念之间」微信群</text>
        <!-- #ifdef APP-PLUS -->
        <text class="qr-sub">点击可放大 · 长按可保存到相册</text>
        <!-- #endif -->
        <!-- #ifdef MP-WEIXIN -->
        <text class="qr-sub">点击可放大 · 长按可识别二维码</text>
        <!-- #endif -->
        <!-- #ifdef H5 -->
        <text class="qr-sub">点击可放大</text>
        <!-- #endif -->
        <view v-if="CONTACT_EMAIL" class="mail-line">
          <text class="mail-label">邮箱</text>
          <text class="mail-text">{{ CONTACT_EMAIL }}</text>
          <text class="mail-copy" @tap="copyEmail">复制</text>
        </view>
      </view>
    </view>

    <!-- 全屏查看二维码 -->
    <view v-if="qrViewerOpen" class="qr-viewer" @tap="qrViewerOpen = false">
      <!-- #ifdef APP-PLUS -->
      <image class="qr-viewer-img" src="/static/pic/wx-code.png" mode="widthFix" @longpress="saveQrCode"
        @tap.stop />
      <!-- #endif -->
      <!-- #ifdef MP-WEIXIN -->
      <image class="qr-viewer-img" src="/static/pic/wx-code.png" mode="widthFix" show-menu-by-longpress
        @tap.stop />
      <!-- #endif -->
      <!-- #ifdef H5 -->
      <image class="qr-viewer-img" src="/static/pic/wx-code.png" mode="widthFix" @tap.stop />
      <!-- #endif -->
      <!-- #ifdef APP-PLUS -->
      <text class="qr-viewer-hint">长按保存到相册 · 点击空白关闭</text>
      <!-- #endif -->
      <!-- #ifdef MP-WEIXIN -->
      <text class="qr-viewer-hint">长按保存 / 识别二维码 · 点击空白关闭</text>
      <!-- #endif -->
      <!-- #ifdef H5 -->
      <text class="qr-viewer-hint">点击空白关闭</text>
      <!-- #endif -->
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
  overflow: hidden;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 60%, var(--n-secondary) 140%);
  box-shadow: 0 0 0 3px var(--n-accentDim), 0 12px 22px -14px var(--n-shadow);
  color: var(--n-textOnAccent);
}
.avatar-img {
  width: 100%;
  height: 100%;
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

/* ---------------- 联系我们 ---------------- */
.contact-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(58, 46, 32, 0.36);
}
.contact-dialog {
  width: 100%;
  max-width: 320px;
  padding: 18px 20px 20px;
  box-sizing: border-box;
  border-radius: 24px;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  box-shadow: 0 26px 60px -28px var(--n-shadow);
}
.contact-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.contact-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1.6px;
  color: var(--n-text);
}
.contact-close {
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}
.qr-wrap {
  display: flex;
  justify-content: center;
  padding: 14px 0 12px;
}
.qr-img {
  width: 208px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 14px 30px -22px var(--n-shadow);
}
.qr-tip {
  display: block;
  text-align: center;
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--n-text);
}
.qr-sub {
  display: block;
  margin-top: 7px;
  padding: 0 10px;
  text-align: center;
  font-size: 10.5px;
  line-height: 1.8;
  letter-spacing: 0.4px;
  color: var(--n-textFaint);
}
.mail-line {
  margin-top: 16px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid var(--n-border);
}
.mail-label {
  font-size: 10.5px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}
.mail-text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 13px;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
}
.mail-copy {
  flex: 0 0 auto;
  padding: 4px 10px;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
  background: var(--n-accentDim);
}

.qr-viewer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 200;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(24, 20, 14, 0.88);
}
.qr-viewer-img {
  width: 82vw;
  border-radius: 14px;
  background: #fff;
}
.qr-viewer-hint {
  margin-top: 18px;
  font-size: 11px;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 0.66);
}
</style>
