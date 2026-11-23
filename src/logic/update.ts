/**
 * 版本更新逻辑（平台分支一律用条件编译，避免运行时判定）。
 * - 小程序：微信 UpdateManager（冷启动自动检查，onUpdateReady 后 applyUpdate）。
 * - App：TODO 需接入 uni-upgrade-center（wgt）或应用市场更新。
 * - H5：无原生更新能力，不处理。
 */
import { confirmModal, toast } from '@/utils/ui'

let ready = false

/** 在 App onLaunch 调用，监听小程序新版本就绪 */
export function initUpdate() {
  // #ifdef MP-WEIXIN
  const mgr = (uni as any).getUpdateManager()
  mgr.onUpdateReady(() => {
    ready = true
  })
  mgr.onUpdateFailed(() => {})
  // #endif
}

/** 点击「版本更新」：二次确认后应用更新 */
export async function requestUpdate() {
  // #ifdef MP-WEIXIN
  const mgr = (uni as any).getUpdateManager()
  if (!ready) {
    toast('当前已是最新版本')
    return
  }
  const ok = await confirmModal({
    title: '版本更新',
    content: '发现新版本，是否立即更新？',
    confirmText: '更新'
  })
  if (ok) mgr.applyUpdate()
  // #endif
  // #ifdef APP-PLUS
  // TODO: App 端版本更新。可选：
  //   1) 整包更新：跳转应用市场 / 官网下载页；
  //   2) 资源热更：接入 uni-upgrade-center 做 wgt 差量更新。
  toast('App 端更新功能开发中')
  // #endif
}
