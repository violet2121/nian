/**
 * 全局配置：所有「不想写进仓库」的值都从这里读。
 *
 * 真实值放在项目根目录的 .env.local（已在 .gitignore 中，不提交、不推送）；
 * 仓库里只提交 .env.example（键名 + 空值）。新机器上 `cp .env.example .env.local` 即可。
 *
 * 安全边界：
 *   - 这里的值在构建时会被内联进前端产物（H5 的 js / 小程序包 / App 资源），
 *     属于「公开但不想进仓库」的信息，不能用来放密钥；
 *   - AppSecret 等密钥只能放云函数的环境变量，或本地未提交的 wx.local.js。
 *
 * 留空时的行为：联系方式不展示、H5 扫码登录不可用、灰度白名单为空（不限制）。
 */

/** 联系我们邮箱（我的 · 联系我们、隐私政策、用户协议） */
export const CONTACT_EMAIL = String(import.meta.env.VITE_CONTACT_EMAIL || '').trim()

/** 灰度期白名单账号（英文逗号分隔，可空） */
export const ALLOW_ACCOUNTS = String(import.meta.env.VITE_ALLOW_ACCOUNTS || '')
  .split(',')
  .map((s: string) => s.trim())
  .filter((s: string) => !!s)

/** 微信登录相关 */
export const WX_LOGIN_CONFIG = {
  /** 微信开放平台「网站应用」—— H5 扫码登录（前端拼二维码用） */
  h5: {
    appid: (import.meta.env.VITE_WX_H5_APPID || '').trim(),
    /** 扫码后的回调地址：uniCloud「h5-callback」云函数开启 URL 化后的 https 地址 */
    redirectUri: (import.meta.env.VITE_WX_H5_REDIRECT_URI || '').trim(),
    /** 网页扫码登录固定用 snsapi_login */
    scope: 'snsapi_login'
  },

  /** 云函数名（前端通过 uniCloud.callFunction 调用） */
  cloud: {
    login: 'login',
    getProfile: 'get-profile',
    updateProfile: 'update-profile',
    register: 'register',
    passwordLogin: 'password-login'
  }
} as const
