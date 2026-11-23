<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/utils/ui'
import { hasConsent, requestConsent, requestMpPrivacyAuthorize } from '@/logic/privacy'
import { armAvatarGuard, clearAvatarGuard } from '@/utils/avatar-guard'

const emit = defineEmits<{ (e: 'back'): void }>()

const auth = useAuthStore()

const nickname = ref(auth.nickname)
/** 新选择的本地图片路径（未上传前仅本地预览） */
const picked = ref('')
const badAvatar = ref('')

const avatarSrc = computed(() => {
  if (picked.value) return picked.value
  return auth.avatarUrl && auth.avatarUrl !== badAvatar.value ? auth.avatarUrl : ''
})

const identity = computed(() => auth.account)

function onAvatarTap() {
  armAvatarGuard(() => toast('头像未打开：请在小程序后台声明「收集你的昵称、头像」隐私权限'))
}

function onChooseAvatar(e: any) {
  clearAvatarGuard()
  const url = e && e.detail && e.detail.avatarUrl
  if (url) picked.value = url
}

/** 非小程序端（H5 / App）从相册或相机选图 */
function pickImage() {
  if (!hasConsent()) {
    askConsent()
    return
  }
  requestMpPrivacyAuthorize().then((ok) => {
    if (!ok) {
      askConsent()
      return
    }
    uni.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const p = (res.tempFilePaths as string[])[0]
        if (p) picked.value = p
      }
    })
  })
}

/** 头像属于隐私接口，未同意时先引导同意 */
const agreed = ref(hasConsent())

function askConsent() {
  requestConsent('需同意隐私政策后才能更换头像')
}

function onPrivacyAgreed() {
  agreed.value = true
}

onMounted(() => {
  uni.$on('nian:privacy-agreed', onPrivacyAgreed)
})

onUnmounted(() => {
  clearAvatarGuard()
  uni.$off('nian:privacy-agreed', onPrivacyAgreed)
})

async function onSave() {
  const nick = nickname.value.trim()
  if (!nick) {
    toast('请输入昵称')
    return
  }
  await auth.saveProfile(nick, picked.value)
  emit('back')
}

function onLogout() {
  uni.showModal({
    title: '退出登录',
    content: '退出后本机修行记录仍会保留，确定退出？',
    confirmText: '退出',
    success: (r) => {
      if (!r.confirm) return
      auth.logout()
      emit('back')
    }
  })
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">个人资料</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <view class="form n-card">
        <!-- #ifdef MP-WEIXIN -->
        <button v-if="agreed" class="avatar-pick" open-type="chooseAvatar" @tap="onAvatarTap" @chooseavatar="onChooseAvatar">
          <image v-if="avatarSrc" class="avatar-img" :src="avatarSrc" mode="aspectFill" @error="badAvatar = avatarSrc" />
          <AppIcon v-else name="user-avatar" :size="34" tone="textOnAccent" />
        </button>
        <view v-else class="avatar-pick" @tap="askConsent">
          <image v-if="avatarSrc" class="avatar-img" :src="avatarSrc" mode="aspectFill" @error="badAvatar = avatarSrc" />
          <AppIcon v-else name="user-avatar" :size="34" tone="textOnAccent" />
        </view>
        <!-- #endif -->
        <!-- #ifndef MP-WEIXIN -->
        <view class="avatar-pick" @tap="pickImage">
          <image v-if="avatarSrc" class="avatar-img" :src="avatarSrc" mode="aspectFill" @error="badAvatar = avatarSrc" />
          <AppIcon v-else name="user-avatar" :size="34" tone="textOnAccent" />
        </view>
        <!-- #endif -->
        <text class="avatar-hint">点击更换头像</text>

        <text class="field-label">昵称</text>
        <view class="n-input">
          <input
            v-model="nickname"
            type="nickname"
            placeholder="请输入昵称"
            placeholder-class="n-ph"
            :maxlength="20"
          />
        </view>

        <view v-if="identity" class="identity">
          <text>{{ identity }}</text>
        </view>

        <view class="n-btn save-btn" @tap="onSave">
          <text>保存资料</text>
        </view>
      </view>

      <view class="n-btn-ghost logout-btn" @tap="onLogout">
        <text>退出登录</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 18px 20px;
}
.avatar-pick {
  margin: 0;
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
.avatar-img {
  width: 100%;
  height: 100%;
}
.avatar-hint {
  margin-top: 10px;
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
.field-label {
  align-self: flex-start;
  margin: 20px 0 8px;
  font-size: 12px;
  letter-spacing: 1.2px;
  color: var(--n-textDim);
}
.n-input {
  width: 100%;
}
.identity {
  margin-top: 12px;
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
}
.save-btn {
  width: 100%;
  margin-top: 22px;
}
.logout-btn {
  margin-top: 14px;
}
</style>
