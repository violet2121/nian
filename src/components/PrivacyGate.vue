<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { getConsent, openPrivacyDoc, setConsent } from '@/logic/privacy'

const agreed = ref(getConsent() === 'agreed')
const dialogOpen = ref(getConsent() === '')

function openDialog() {
  dialogOpen.value = true
}

/** 协议页同意后回到首页时，收起首启弹框 */
function onAgreed() {
  agreed.value = true
  dialogOpen.value = false
}

function agree() {
  setConsent('agreed')
  onAgreed()
  uni.$emit('nian:privacy-agreed')
  uni.showToast({ title: '已同意', icon: 'none' })
}

function useLocal() {
  setConsent('local')
  dialogOpen.value = false
  uni.showToast({ title: '已切换为仅本地使用', icon: 'none' })
}

onMounted(() => {
  uni.$on('nian:privacy-ask', openDialog)
  uni.$on('nian:privacy-agreed', onAgreed)
})

onUnmounted(() => {
  uni.$off('nian:privacy-ask', openDialog)
  uni.$off('nian:privacy-agreed', onAgreed)
})
</script>

<template>
  <!-- 首次启动的隐私告知；协议正文已改为独立页面（pages/legal/legal） -->
  <view v-if="dialogOpen" class="pg-mask">
    <view class="pg-card">
      <text class="pg-title">隐私与用户协议</text>
      <view class="pg-desc">
        欢迎使用「一念之间」。只有在你主动登录、修改头像或使用云端备份时，我们才会收集必要信息：微信
        openid、邮箱或手机号、你选择的头像、备份的目标与记录。我们不收集定位与通讯录，也不会出售你的数据。
      </view>
      <view class="pg-links">
        <text class="pg-link" @tap="openPrivacyDoc('privacy')">《隐私政策》</text>
        <text class="pg-link" @tap="openPrivacyDoc('agreement')">《用户协议》</text>
      </view>
      <view class="pg-actions">
        <view class="pg-btn ghost" @tap="useLocal">仅本地使用</view>
        <view class="pg-btn primary" @tap="agree">同意并继续</view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.pg-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 360;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 26px;
  box-sizing: border-box;
  overflow: hidden;
  background: rgba(58, 46, 32, 0.42);
}

.pg-card {
  width: 100%;
  max-width: 336px;
  padding: 22px 20px 18px;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  box-shadow: 0 26px 60px -28px var(--n-shadow);
}

.pg-title {
  display: block;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1.6px;
  color: var(--n-text);
}

.pg-desc {
  display: block;
  width: 100%;
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.9;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
  white-space: normal;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.pg-links {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.pg-link {
  font-size: 12.5px;
  color: var(--n-accentDeep);
}

.pg-actions {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.pg-btn {
  flex: 1 1 0;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 13px;
  font-size: 13px;
  letter-spacing: 1.2px;
}

.pg-btn.primary {
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-weight: 600;
}

.pg-btn.ghost {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--n-border);
  color: var(--n-textDim);
}
</style>
