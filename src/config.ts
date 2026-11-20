/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-19 02:45:26
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-19 23:43:20
 * @FilePath: /nian/code/src/config.ts
 * @Description: 
 */
/**
 * 全局配置：微信登录相关。
 *
 * 安全约定：AppSecret 绝不能出现在前端代码里，只能放在云函数（uniCloud）里。
 * 前端只需要 H5 二维码相关的公开信息，以及云函数名。
 */
export const WX_LOGIN_CONFIG = {
  /** 微信开放平台「网站应用」—— H5 扫码登录（前端拼二维码用） */
  h5: {
    appid: 'wx0000000000000000', 
    /** 扫码后的回调地址：uniCloud「h5-callback」云函数开启 URL 化后的 https 地址 */
    redirectUri: '', // TODO: 见 README「H5 扫码登录」配置步骤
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
