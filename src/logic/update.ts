/**
 * 版本更新逻辑。
 * - 小程序：微信 UpdateManager（冷启动自动检查，onUpdateReady 后 applyUpdate）。
 * - App：TODO 需接入 uni-upgrade-center（wgt）或应用市场更新。
 * - H5：屏蔽（无原生更新能力）。
 */
import { detectPlatform } from './auth'
import { confirmModal, toast } from '@/utils/ui'

let ready = false

/** 在 App onLaunch 调用，监听小程序新版本就绪 */
export function initUpdate() {
  if (detectPlatform() !== 'mp-weixin') return
  const mgr = (uni as any).getUpdateManager()
  mgr.onUpdateReady(() => {
    ready = true
  })
  mgr.onUpdateFailed(() => {})
}

/** 点击「版本更新」：二次确认后应用更新 */
export async function requestUpdate() {
  const platform = detectPlatform()

  if (platform === 'mp-weixin') {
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
    return
  }

  if (platform === 'app') {
    // TODO: App 端版本更新。可选：
    //   1) 整包更新：跳转应用市场 / 官网下载页；
    //   2) 资源热更：接入 uni-upgrade-center 做 wgt 差量更新。
    toast('App 端更新功能开发中')
    return
  }
}
