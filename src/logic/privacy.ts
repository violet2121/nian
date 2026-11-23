/**
 * 隐私同意状态与协议入口
 * - agreed：已同意隐私政策，允许登录 / 上传头像 / 云端备份
 * - local：仅本地使用，拒绝联网相关功能
 */
const KEY = 'nian-privacy-consent:v1'

export type ConsentState = 'agreed' | 'local' | ''

export function getConsent(): ConsentState {
  try {
    const v = uni.getStorageSync(KEY)
    return v === 'agreed' || v === 'local' ? v : ''
  } catch (e) {
    return ''
  }
}

export function setConsent(v: 'agreed' | 'local') {
  try {
    uni.setStorageSync(KEY, v)
  } catch (e) {
    /* ignore */
  }
}

export function hasConsent(): boolean {
  return getConsent() === 'agreed'
}

/** 需要同意时提示并唤起首页的隐私弹窗 */
export function requestConsent(reason = '需同意隐私政策后才能使用该功能') {
  uni.showToast({ title: reason, icon: 'none' })
  uni.$emit('nian:privacy-ask')
}

/** 打开协议正文：独立页面，返回键可直接退出，不依赖首页浮层 */
export function openPrivacyDoc(kind: 'privacy' | 'agreement' = 'privacy') {
  uni.navigateTo({
    url: `/pages/legal/legal?kind=${kind}`,
    fail: (err: any) => {
      uni.showToast({ title: err?.errMsg || '打开失败', icon: 'none' })
    }
  })
}

/** 微信原生隐私授权兜底：未配置指引或低版本时直接放行 */
export function requestMpPrivacyAuthorize(): Promise<boolean> {
  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    const w = (globalThis as any).wx
    if (w && typeof w.requirePrivacyAuthorize === 'function') {
      w.requirePrivacyAuthorize({
        success: () => resolve(true),
        fail: () => resolve(false)
      })
      return
    }
    // #endif
    resolve(true)
  })
}
