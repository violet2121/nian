/**
 * H5 桌面端手机视口模拟检测。
 * 桌面浏览器给 <html> 打标记，由 App.vue 的全局样式把 uni-app 收进 750px 居中容器；
 * 手机 / 平板保持原样。App 与小程序端整段会被条件编译移除。
 */
export function initDesktopFrame() {
  // #ifdef H5
  try {
    const ua = navigator.userAgent || ''
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)
    // iPadOS 13+ 的 UA 伪装成 Macintosh，用触摸点数兜底识别，避免被当成桌面
    const isIpadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1
    if (!isMobile && !isIpadOS) {
      document.documentElement.classList.add('n-desktop-frame')
    }
  } catch (e) {
    /* 取不到 UA 时按手机处理，不改变布局 */
  }
  // #endif
}
