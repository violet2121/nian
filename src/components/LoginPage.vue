<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { buildQrLoginUrl, randomState } from '@/logic/auth'
import { hasConsent, requestConsent } from '@/logic/privacy'
import { toast } from '@/utils/ui'
import { armAvatarGuard, clearAvatarGuard } from '@/utils/avatar-guard'
import AppIcon from '@/components/ui/AppIcon.vue'

/** 加载失败的头像地址，失败时回退到默认图标 */
const badAvatar = ref('')
const showAvatar = computed(() => !!auth.avatarUrl && auth.avatarUrl !== badAvatar.value)

const emit = defineEmits<{ (e: 'back'): void }>()

const auth = useAuthStore()
/** 是否小程序端：编译期确定，供模板条件使用 */
const isMp = (() => {
  // #ifdef MP-WEIXIN
  return true
  // #endif
  return false
})()

// H5 扫码登录：state 用于防 CSRF，二维码过期后需刷新
const qrState = ref(randomState())
const qrUrl = computed(() => buildQrLoginUrl(qrState.value))
const qrReady = computed(() => !!qrUrl.value)

// 小程序完善资料（头像 + 昵称）
const pendingAvatar = ref('')
const pendingNick = ref('')

// 登录方式：小程序只有微信；H5 / App 默认账号密码，可手动切到微信
let initialMode: 'wechat' | 'account' = 'account'
// #ifdef MP-WEIXIN
initialMode = 'wechat'
// #endif
const authMode = ref<'wechat' | 'account'>(initialMode)
const accountAction = ref<'login' | 'register'>('login')
const account = ref('')
const password = ref('')
const password2 = ref('')
const accountBusy = ref(false)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^1[3-9]\d{9}$/
const PWD_RE = /^(?=.*[A-Za-z])(?=.*\d).{6,20}$/

function refreshQr() {
  qrState.value = randomState()
}

/** 点「演示账号」自动填入 */
function fillDemo() {
  accountAction.value = 'login'
  account.value = 'admin'
  password.value = 'admin'
}

async function doLogin() {
  if (!hasConsent()) {
    requestConsent('登录前需同意隐私政策')
    return
  }
  await auth.login()
  // 首次登录没有昵称：留在本页完善资料；已有资料直接回到「我的」
  if (auth.loggedIn && auth.nickname) emit('back')
}

function doLogout() {
  auth.logout()
}

async function submitAccount() {
  if (!hasConsent()) {
    requestConsent('登录或注册前需同意隐私政策')
    return
  }
  const acc = account.value.trim()
  // 内置演示账号：不校验密码规则，也不请求云端
  if (acc === 'admin') {
    if (accountAction.value === 'register') {
      toast('admin 为演示账号，请换一个')
      return
    }
    if (password.value !== 'admin') {
      toast('演示账号密码为 admin')
      return
    }
    auth.demoLogin()
    toast('已进入演示账号')
    emit('back')
    return
  }
  if (!EMAIL_RE.test(acc) && !PHONE_RE.test(acc)) {
    toast('请输入正确的邮箱或手机号')
    return
  }
  if (!PWD_RE.test(password.value)) {
    toast('密码需 6-20 位，且同时包含数字和字母')
    return
  }
  if (accountAction.value === 'register' && password.value !== password2.value) {
    toast('两次输入的密码不一致')
    return
  }
  if (accountBusy.value) return
  accountBusy.value = true
  try {
    if (accountAction.value === 'register') {
      await auth.register(acc, password.value)
      toast('注册成功')
    } else {
      await auth.passwordLogin(acc, password.value)
      toast('登录成功')
    }
    emit('back')
  } catch (e: any) {
    toast(e?.message || '操作失败')
  } finally {
    accountBusy.value = false
  }
}

function onAvatarTap() {
  armAvatarGuard(() => toast('头像未打开：请在小程序后台声明「收集你的昵称、头像」隐私权限'))
}

function onChooseAvatar(e: any) {
  clearAvatarGuard()
  pendingAvatar.value = e.detail.avatarUrl || ''
}

onUnmounted(clearAvatarGuard)

function onNickInput(e: any) {
  pendingNick.value = e.detail.value || ''
}

async function confirmProfile() {
  if (!pendingNick.value.trim()) {
    toast('请输入昵称')
    return
  }
  await auth.saveProfile(pendingNick.value.trim(), pendingAvatar.value)
  emit('back')
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">登录</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <!-- 已登录 -->
      <view v-if="auth.loggedIn" class="logged-wrap">
        <!-- 小程序：登录后未完善资料时，先引导设置头像昵称 -->
        <!-- #ifdef MP-WEIXIN -->
        <view v-if="!auth.nickname" class="profile-setup n-card">
          <text class="setup-title">完善资料</text>
          <text class="setup-desc">选个头像和昵称，让修行更有身份感</text>
          <button class="avatar-pick" open-type="chooseAvatar" @tap="onAvatarTap" @chooseavatar="onChooseAvatar">
            <image v-if="pendingAvatar" class="avatar-pick-img" :src="pendingAvatar" mode="aspectFill" />
            <AppIcon v-else name="user-avatar" :size="30" tone="textOnAccent" />
          </button>
          <text class="avatar-pick-hint">点击更换头像</text>
          <view class="n-input nick-input">
            <input
              type="nickname"
              :value="pendingNick"
              placeholder="请输入昵称"
              placeholder-class="n-ph"
              @input="onNickInput"
            />
          </view>
          <view class="n-btn save-btn" @tap="confirmProfile">
            <text>保存资料</text>
          </view>
        </view>
        <!-- #endif -->

        <!-- 资料展示（小程序完善资料后 / H5 / App） -->
        <view v-if="auth.nickname || !isMp" class="profile n-card">
          <view class="avatar">
            <image v-if="showAvatar" class="avatar-img" :src="auth.avatarUrl" mode="aspectFill" @error="badAvatar = auth.avatarUrl" />
            <AppIcon v-else name="user-avatar" :size="28" tone="textOnAccent" />
          </view>
          <view class="profile-main">
            <text class="nick">{{ auth.nickname || auth.account || '微信用户' }}</text>
            <text class="profile-hint">{{ auth.account ? '账号已登录' : '已通过微信登录' }}</text>
          </view>
        </view>

        <view class="n-btn-ghost logout-btn" @tap="doLogout">
          <text>退出登录</text>
        </view>
      </view>
      <view v-else class="login-box">
        <!-- 登录方式切换（小程序只有微信登录，不显示） -->
        <!-- #ifndef MP-WEIXIN -->
        <view class="mode-switch">
          <view class="mode-item" :class="{ active: authMode === 'wechat' }" @tap="authMode = 'wechat'">微信登录</view>
          <view class="mode-item" :class="{ active: authMode === 'account' }" @tap="authMode = 'account'">账号登录</view>
        </view>
        <!-- #endif -->

        <!-- 微信登录 -->
        <view v-if="authMode === 'wechat'" class="mode-panel">
          <!-- H5：微信扫码登录二维码 -->
          <!-- #ifdef H5 -->
          <view v-if="qrReady" class="qr-wrap">
            <iframe class="qr-frame" :src="qrUrl" frameborder="0" scrolling="no" />
            <view class="qr-tools">
              <view class="qr-refresh" @tap="refreshQr">刷新二维码</view>
            </view>
          </view>
          <view v-else class="qr-empty">
            <text class="qr-empty-title">H5 扫码登录未配置</text>
            <text class="qr-empty-desc">请先在 src/config.ts 补全网站应用 AppID 与回调地址</text>
          </view>
          <!-- #endif -->

          <!-- 小程序 / App：微信一键授权登录 -->
          <!-- #ifndef H5 -->
          <view class="auth-btn" :class="{ 'is-loading': auth.logging }" @tap="doLogin">
            <AppIcon name="wechat" :size="22" color="#fff" />
            <text class="auth-btn-text">微信一键授权登录</text>
          </view>
          <!-- <text class="auth-note">登录后可将修行数据同步到云端</text> -->
          <!-- #endif -->
        </view>

        <!-- 账号登录 / 注册（仅 App / H5） -->
        <!-- #ifndef MP-WEIXIN -->
        <view v-if="authMode === 'account'" class="mode-panel account-panel">
          <view class="ac-switch">
            <view class="ac-switch-item" :class="{ active: accountAction === 'login' }" @tap="accountAction = 'login'">登录</view>
            <view class="ac-switch-item" :class="{ active: accountAction === 'register' }" @tap="accountAction = 'register'">注册</view>
          </view>
          <view class="n-input ac-input">
            <input v-model="account" placeholder="邮箱或手机号" placeholder-class="n-ph" />
          </view>
          <view class="n-input ac-input">
            <input v-model="password" :password="true" placeholder="密码（6-20 位，含数字和字母）" placeholder-class="n-ph" />
          </view>
          <view v-if="accountAction === 'register'" class="n-input ac-input">
            <input v-model="password2" :password="true" placeholder="再次输入密码" placeholder-class="n-ph" />
          </view>
          <view class="ac-btn" :class="{ busy: accountBusy }" @tap="submitAccount">
            <text>{{ accountAction === 'register' ? '注册并登录' : '登录' }}</text>
          </view>
          <text class="ac-hint">密码需 6-20 位，且同时包含数字和字母</text>
          <!-- <text v-if="accountAction === 'login'" class="demo-hint" @tap="fillDemo">演示账号：admin / admin</text> -->
        </view>
        <!-- #endif -->
      </view>

      <view class="foot-tip">
        <text v-if="authMode === 'wechat'" class="foot-tip-text">仅用于获取微信身份标识，不会读取你的聊天与好友信息</text>
        <!-- #ifndef MP-WEIXIN -->
        <text v-else class="foot-tip-text">密码加密存储，不会以明文保存</text>
        <!-- #endif -->
      </view>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.profile {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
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

.logged-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.logout-btn {
  margin-top: 2px;
}

.profile-setup {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 18px 20px;
}
.setup-title {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  color: var(--n-text);
}
.setup-desc {
  margin-top: 8px;
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
.avatar-pick {
  margin-top: 18px;
  padding: 0;
  width: 82px;
  height: 82px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 60%, var(--n-secondary) 140%);
  border: none;
  box-shadow: 0 0 0 3px var(--n-accentDim), 0 12px 22px -14px var(--n-shadow);
  color: #fff;
}
.avatar-pick::after {
  border: none;
}
.avatar-pick-img {
  width: 100%;
  height: 100%;
}
.avatar-pick-hint {
  margin-top: 8px;
  font-size: 10.5px;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}
.nick-input {
  margin-top: 18px;
  width: 100%;
}
.save-btn {
  margin-top: 16px;
  width: 100%;
}

.login-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
}
.qr-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.qr-frame {
  width: 300px;
  height: 400px;
  border: none;
  border-radius: 16px;
  background: #fff;
}
.qr-tools {
  margin-top: 12px;
}
.qr-refresh {
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
  padding: 6px 16px;
  border-radius: 999px;
  border: 1px solid var(--n-accentDim);
  background: rgba(255, 255, 255, 0.6);
}
.qr-empty {
  padding: 60px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.qr-empty-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1.4px;
  color: var(--n-text);
}
.qr-empty-desc {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--n-textFaint);
}

.auth-btn {
  width: 100%;
  height: 50px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  background: #07c160;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1.4px;
  box-shadow: 0 12px 24px -14px rgba(7, 193, 96, 0.6);
}
.auth-btn.is-loading {
  opacity: 0.7;
}
.auth-btn-text {
  color: #fff;
}
.auth-note {
  margin-top: 16px;
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}

.mode-switch {
  display: flex;
  gap: 8px;
  width: 100%;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--n-border);
}
.mode-item {
  flex: 1 1 0;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  font-size: 13px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.mode-item.active {
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-weight: 600;
}
.mode-panel {
  width: 100%;
  margin-top: 20px;
}
.account-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ac-switch {
  display: flex;
  align-self: center;
  gap: 4px;
  padding: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--n-border);
}
.ac-switch-item {
  padding: 5px 18px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.ac-switch-item.active {
  background: var(--n-accentDim);
  color: var(--n-accentDeep);
  font-weight: 600;
}
.ac-input {
  width: 100%;
}
.ac-btn {
  height: 48px;
  border-radius: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 2px;
  box-shadow: 0 12px 22px -14px var(--n-shadow);
}
.ac-btn.busy {
  opacity: 0.7;
}
.ac-hint {
  text-align: center;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}
.demo-hint {
  margin-top: 8px;
  text-align: center;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-accentDeep);
  opacity: 0.85;
}

.foot-tip {
  margin: 30px 0 10px;
  text-align: center;
}
.foot-tip-text {
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.85;
}
</style>
