'use strict'
/**
 * 本地密钥模板（本文件会被提交，只放空值）
 *
 * 用法：复制本文件为同目录的 wx.local.js，填入真实值。
 *   wx.local.js 已在 .gitignore 中，不会提交、不会推送。
 *
 * 优先级：云函数环境变量 > wx.local.js > 空。
 * 线上建议只用 uniCloud 控制台的「云函数 → 配置 → 环境变量」，
 * wx.local.js 仅供本地调试；否则上传云函数时会把明文密钥带到云端目录里。
 *
 * 环境变量名：
 *   WX_MP_APPID   / WX_MP_SECRET    小程序（公众平台 → 开发管理 → 开发设置）
 *   WX_APP_APPID  / WX_APP_SECRET   移动应用（开放平台，App 登录用）
 *   WX_H5_APPID   / WX_H5_SECRET    网站应用（开放平台，H5 扫码用）
 *   ALLOW_ACCOUNTS                  灰度白名单账号，英文逗号分隔（gate-config 读取）
 */
module.exports = {
  mpAppId: '',
  mpSecret: '',
  appAppId: '',
  appSecret: '',
  h5AppId: '',
  h5Secret: ''
}
