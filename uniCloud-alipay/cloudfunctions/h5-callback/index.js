/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-19 03:07:59
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-19 23:39:48
 * @FilePath: /nian/code/uniCloud-alipay/cloudfunctions/h5-callback/index.js
 * @Description: 
 */
'use strict'
/**
 * H5 扫码登录回调云函数（需开启「云函数 URL 化」）。
 *
 * 流程：
 *   1. 前端 iframe 加载微信「网站应用」二维码（redirect_uri 指向本函数的 URL 化地址）
 *   2. 用户扫码后，微信带着 code/state 302 跳转到本函数
 *   3. 本函数用 code 换 openid、签发 token，再 302 跳回前端（token 挂在 query 上）
 *
 * URL 化入参：event.queryStringParameters.code / .state
 */
const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const sessions = db.collection('sessions')

// H5 扫码用「网站应用」的 AppID/AppSecret，从云函数环境变量读取，不写进代码
const WX_CONFIG = {
  h5: { appid: process.env.WX_H5_APPID || '', secret: process.env.WX_H5_SECRET || '' }
}

// ===== H5 前端地址（扫码成功后跳回，TODO）=====
// 例如 https://your-app.com/#/index
const FRONTEND_URL = ''

function redirect(location) {
  return {
    mpserverlessComposedResponse: true,
    statusCode: 302,
    headers: { Location: location }
  }
}

exports.main = async (event) => {
  const q = (event && event.queryStringParameters) || event || {}
  const { code, state } = q

  // TODO: 校验 state（防 CSRF）。前端生成 state 后应交给后端记录并比对，这里暂不实现。

  if (!code || !FRONTEND_URL) {
    return redirect(FRONTEND_URL ? `${FRONTEND_URL}?login_error=1` : 'about:blank')
  }

  try {
    const cfg = WX_CONFIG.h5
    if (!cfg.appid || !cfg.secret) throw new Error('未配置网站应用 AppID/Secret')

    const res = await uniCloud.httpclient.request(
      'https://api.weixin.qq.com/sns/oauth2/access_token',
      {
        method: 'GET',
        data: { appid: cfg.appid, secret: cfg.secret, code, grant_type: 'authorization_code' },
        dataType: 'json'
      }
    )
    const d = res.data || {}
    if (!d.openid) throw new Error(d.errmsg || '微信登录失败')

    const openid = d.openid
    const unionid = d.unionid || ''

    // 查找或创建用户
    let user
    const exist = await users.where({ openid }).get()
    if (exist.data && exist.data.length) {
      user = exist.data[0]
    } else {
      const add = await users.add({ openid, unionid, nickname: '', avatarUrl: '', createdAt: Date.now() })
      user = { _id: add.id, openid, unionid, nickname: '', avatarUrl: '' }
    }

    const token = crypto.randomBytes(24).toString('hex')
    await sessions.add({ token, openid, expire: Date.now() + 30 * 24 * 3600 * 1000 })

    const sep = FRONTEND_URL.includes('?') ? '&' : '?'
    const loc =
      `${FRONTEND_URL}${sep}token=${token}` +
      `&openid=${encodeURIComponent(openid)}` +
      `&nickname=${encodeURIComponent(user.nickname || '')}` +
      `&avatarUrl=${encodeURIComponent(user.avatarUrl || '')}`
    return redirect(loc)
  } catch (e) {
    return redirect(`${FRONTEND_URL}?login_error=1`)
  }
}
