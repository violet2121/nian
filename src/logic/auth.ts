/**
 * 微信登录平台枚举与纯函数（数据/逻辑层，与 UI 解耦）。
 */
import { WX_LOGIN_CONFIG } from '@/config'

export type LoginPlatform = 'h5' | 'mp-weixin' | 'app'

/** 当前运行平台：编译期确定，避免真机调试等环境下的运行时误判 */
export function detectPlatform(): LoginPlatform {
  let platform: LoginPlatform = 'h5'
  // #ifdef MP-WEIXIN
  platform = 'mp-weixin'
  // #endif
  // #ifdef APP-PLUS
  platform = 'app'
  // #endif
  return platform
}

/** 生成一次性 state，用于防 CSRF（后端应校验回传的 state） */
export function randomState(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/**
 * H5 扫码登录：生成微信「网站应用」二维码页地址。
 * 用法：在 H5 页面里以 iframe 承载该地址，用户扫码后微信会
 * 带着 code 重定向到 redirectUri（即后端回调），由后端完成 code 换 session。
 */
export function buildQrLoginUrl(state: string): string {
  const { appid, redirectUri, scope } = WX_LOGIN_CONFIG.h5
  if (!appid) return ''
  const params = [
    `appid=${encodeURIComponent(appid)}`,
    `redirect_uri=${encodeURIComponent(redirectUri)}`,
    `response_type=code`,
    `scope=${scope}`,
    `state=${encodeURIComponent(state)}`
  ].join('&')
  return `https://open.weixin.qq.com/connect/qrconnect?${params}#wechat_redirect`
}

/**
 * 解析登录回调里的 token / openid 等（后端重定向回前端时挂在 URL query 上）。
 * 仅 H5 扫码登录会走 URL 回调；小程序 / App 用 uni.login，不走这里。
 * 返回 null 表示当前地址里没有登录回调参数。
 */
export function parseCallbackQuery(): Record<string, string> | null {
  // #ifndef H5
  return null
  // #endif

  // #ifdef H5
  const g = globalThis as any
  let raw = ''
  try {
    raw = (g.location && (g.location.search || g.location.hash)) || ''
  } catch (e) {
    return null
  }
  if (!raw) return null

  const q: Record<string, string> = {}
  try {
    const str = raw.replace(/^[^?]*\?/, '').replace(/^#\/?/, '').split('#')[0]
    for (const pair of str.split('&')) {
      const idx = pair.indexOf('=')
      if (idx < 0) continue
      q[decodeURIComponent(pair.slice(0, idx))] = decodeURIComponent(pair.slice(idx + 1))
    }
  } catch (e) {
    return null
  }
  // 只有包含 token 才认为是一次登录回调
  return q.token ? q : null
  // #endif
}
