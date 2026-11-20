<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/utils/ui'

const props = defineProps<{
  visible: boolean
  /** bind：微信绑定账号；change：修改密码 */
  mode: 'bind' | 'change'
}>()

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'done'): void
}>()

const auth = useAuthStore()

const account = ref('')
const oldPassword = ref('')
const password = ref('')
const password2 = ref('')
const busy = ref(false)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^1[3-9]\d{9}$/
const PWD_RE = /^(?=.*[A-Za-z])(?=.*\d).{6,20}$/

const title = computed(() => (props.mode === 'bind' ? '绑定账号' : '修改密码'))
const desc = computed(() =>
  props.mode === 'bind'
    ? '当前微信还没有绑定账号。绑定后可以用账号密码登录，也可以随时修改密码。'
    : '请输入原密码验证身份，新密码需 6-20 位且同时包含数字和字母。'
)

watch(
  () => props.visible,
  (v) => {
    if (!v) return
    account.value = ''
    oldPassword.value = ''
    password.value = ''
    password2.value = ''
    busy.value = false
  }
)

function close() {
  emit('update:visible', false)
}

async function submit() {
  if (busy.value) return
  const pwd = password.value
  const acc = account.value.trim()

  if (props.mode === 'bind' && !EMAIL_RE.test(acc) && !PHONE_RE.test(acc)) {
    toast('请输入正确的邮箱或手机号')
    return
  }
  if (props.mode === 'change' && !oldPassword.value) {
    toast('请输入原密码')
    return
  }
  if (!PWD_RE.test(pwd)) {
    toast(props.mode === 'bind' ? '密码需 6-20 位，且同时包含数字和字母' : '新密码需 6-20 位，且同时包含数字和字母')
    return
  }
  if (pwd !== password2.value) {
    toast('两次输入的密码不一致')
    return
  }

  busy.value = true
  try {
    if (props.mode === 'bind') {
      await auth.bindAccount(acc, pwd)
      toast('账号绑定成功')
    } else {
      await auth.changePassword(oldPassword.value, pwd)
      toast('密码已修改')
    }
    emit('done')
    close()
  } catch (e: any) {
    toast(e?.message || '操作失败，请稍后再试')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <view v-if="visible" class="cd-mask" @tap="close">
    <view class="cd-dialog" @tap.stop>
      <view class="cd-body">
        <text class="cd-title">{{ title }}</text>
        <text class="cd-desc">{{ desc }}</text>
        <view class="cd-form">
          <view v-if="mode === 'bind'" class="n-input cd-input">
            <input v-model="account" placeholder="邮箱或手机号" placeholder-class="n-ph" />
          </view>
          <view v-if="mode === 'change'" class="n-input cd-input">
            <input
              v-model="oldPassword"
              :password="true"
              placeholder="原密码"
              placeholder-class="n-ph"
            />
          </view>
          <view class="n-input cd-input">
            <input
              v-model="password"
              :password="true"
              :placeholder="mode === 'bind' ? '密码（6-20 位，含数字和字母）' : '新密码（6-20 位，含数字和字母）'"
              placeholder-class="n-ph"
            />
          </view>
          <view class="n-input cd-input">
            <input
              v-model="password2"
              :password="true"
              :placeholder="mode === 'bind' ? '再次输入密码' : '再次输入新密码'"
              placeholder-class="n-ph"
            />
          </view>
        </view>
      </view>
      <view class="cd-actions">
        <view class="cd-btn" @tap="close">取消</view>
        <view class="cd-btn is-primary" :class="{ 'is-disabled': busy }" @tap="submit">
          {{ busy ? '提交中…' : '确认' }}
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.cd-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 34px;
  background: rgba(58, 46, 32, 0.34);
}
.cd-dialog {
  width: 100%;
  max-width: 320px;
  overflow: hidden;
  border-radius: 18px;
  background: var(--n-surface);
  box-shadow: 0 26px 60px -32px var(--n-shadow);
}
.cd-body {
  padding: 22px 20px 18px;
}
.cd-title {
  display: block;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.8px;
  color: var(--n-text);
}
.cd-desc {
  display: block;
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.7;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
}
.cd-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 14px;
}
.cd-input {
  border-color: var(--n-accentDim);
}
.cd-actions {
  display: flex;
  border-top: 1px solid var(--n-border);
}
.cd-btn {
  flex: 1 1 0;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  letter-spacing: 1px;
  color: var(--n-textDim);
}
.cd-btn + .cd-btn {
  border-left: 1px solid var(--n-border);
}
.cd-btn.is-primary {
  color: var(--n-accentDeep);
  font-weight: 600;
}
.cd-btn.is-disabled {
  opacity: 0.4;
}
</style>
