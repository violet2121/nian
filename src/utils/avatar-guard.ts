/**
 * 小程序 chooseAvatar 静默失败兜底提示。
 *
 * 微信 button 的 bind:error 仅在 open-type=launchApp 时有效，chooseAvatar 没有失败回调：
 * 当小程序后台「用户隐私保护指引」未声明「收集你的昵称、头像」时，点击只会打印
 * `chooseAvatar:fail api scope is not declared in the privacy agreement`，界面无反应。
 * 这里在点击后计时，若超时仍没有 chooseavatar 回调，给开发者一个明确提示。
 * 仅开发版 / 体验版生效，正式版用户不会被误报打扰。
 */
let timer: ReturnType<typeof setTimeout> | null = null

function isDevMp(): boolean {
  // #ifdef MP-WEIXIN
  try {
    const env = uni.getAccountInfoSync().miniProgram.envVersion
    return env === 'develop' || env === 'trial'
  } catch (e) {
    return false
  }
  // #endif
  // #ifndef MP-WEIXIN
  return false
  // #endif
}

/** 点击头像按钮时调用 */
export function armAvatarGuard(onMiss: () => void) {
  clearAvatarGuard()
  if (!isDevMp()) return
  timer = setTimeout(() => {
    timer = null
    onMiss()
  }, 3000)
}

/** 收到 chooseavatar 回调 / 页面卸载时调用 */
export function clearAvatarGuard() {
  if (timer !== null) {
    clearTimeout(timer)
    timer = null
  }
}
