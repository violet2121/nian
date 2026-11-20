/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-19 03:07:43
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-19 23:42:31
 * @FilePath: /nian/code/uniCloud-alipay/cloudfunctions/login/index.js
 * @Description: 
 */
'use strict'
/**
 * 微信登录云函数：用授权 code 向微信换取 openid/unionid，签发 token，返回用户信息。
 * 首次登录即自动注册（以 openid 作为唯一身份）。
 *
 * 前端调用：uniCloud.callFunction({ name: 'login', data: { platform, code } })
 *   platform: 'mp-weixin' | 'app' | 'h5'
 *   code:     微信授权 code
 */
const crypto = require('crypto')
const db = uniCloud.database()
const users = db.collection('users')
const sessions = db.collection('sessions')

// 密钥来源优先级：云函数环境变量 > 本目录 wx.local.js（已 gitignore）> 空
let localCfg = {}
try {
  localCfg = require('./wx.local.js') || {}
} catch (e) {
  /* 没有本地密钥文件时忽略 */
}
const WX_CONFIG = {
  'mp-weixin': {
    appid: process.env.WX_MP_APPID || localCfg.mpAppId || 'wx0000000000000000',
    secret: process.env.WX_MP_SECRET || localCfg.mpSecret || ''
  },
  app: {
    appid: process.env.WX_APP_APPID || localCfg.appAppId || '',
    secret: process.env.WX_APP_SECRET || localCfg.appSecret || ''
  }, // TODO 移动应用（开放平台）
  h5: {
    appid: process.env.WX_H5_APPID || localCfg.h5AppId || '',
    secret: process.env.WX_H5_SECRET || localCfg.h5Secret || ''
  } // TODO 网站应用（开放平台）
}

/** 用 code 向微信换取 openid / unionid */
async function exchange(platform, code) {
  const cfg = WX_CONFIG[platform]
  if (!cfg || !cfg.appid || !cfg.secret) {
    // 只报告缺哪一项，不输出密钥本身
    const miss = []
    if (!cfg || !cfg.appid) miss.push('appid')
    if (!cfg || !cfg.secret) miss.push('secret')
    throw new Error(`微信配置缺失：${miss.join(' + ')}（platform=${platform}），请在 login/wx.local.js 填 mpSecret 或配置环境变量 WX_MP_SECRET`)
  }
  const isMp = platform === 'mp-weixin'
  const url = isMp
    ? 'https://api.weixin.qq.com/sns/jscode2session'
    : 'https://api.weixin.qq.com/sns/oauth2/access_token'
  const params = isMp
    ? { appid: cfg.appid, secret: cfg.secret, js_code: code, grant_type: 'authorization_code' }
    : { appid: cfg.appid, secret: cfg.secret, code, grant_type: 'authorization_code' }
  const res = await uniCloud.httpclient.request(url, {
    method: 'GET',
    data: params,
    dataType: 'json'
  })
  const d = res.data || {}
  if (!d.openid) {
    const tips = {
      40013: '小程序 AppID 无效，请与公众平台核对',
      40125: 'AppSecret 无效，请到公众平台重新获取',
      40029: 'code 无效或已使用，请重新点击登录',
      40163: 'code 已被使用，请重新点击登录',
      45011: '请求过于频繁，请稍后再试'
    }
    const tip = tips[d.errcode] || d.errmsg || '微信登录失败'
    throw new Error(d.errcode ? `${tip}（errcode ${d.errcode}）` : tip)
  }
  return { openid: d.openid, unionid: d.unionid || '' }
}

/** IP 限流：每 IP 每分钟最多 limit 次，防止被刷（表异常时不阻塞业务） */
async function allowByIP(context, name, limit) {
  try {
    const ip = (context && context.CLIENTIP) || 'unknown'
    const key = `${name}:${ip}`
    const now = Date.now()
    const coll = uniCloud.database().collection('rate_limits')
    const res = await coll.where({ key }).get()
    const row = res.data && res.data[0]
    if (!row) {
      await coll.add({ key, windowStart: now, count: 1 })
      return true
    }
    if (now - (row.windowStart || 0) > 60 * 1000) {
      await coll.doc(row._id).update({ windowStart: now, count: 1 })
      return true
    }
    if ((row.count || 0) >= limit) return false
    await coll.doc(row._id).update({ count: (row.count || 0) + 1 })
    return true
  } catch (e) {
    return true
  }
}

exports.main = async (event, context) => {
  if (!(await allowByIP(context, 'login', 10))) {
    return { code: 1, message: '请求过于频繁，请稍后再试' }
  }
  const { platform, code } = event || {}
  if (!platform || !code) return { code: 1, message: '缺少 platform/code' }

  try {
    const { openid, unionid } = await exchange(platform, code)

    // 查找或创建用户（openid 即唯一身份，首次登录即注册）
    let user
    const exist = await users.where({ openid }).get()
    if (exist.data && exist.data.length) {
      user = exist.data[0]
    } else {
      const add = await users.add({
        openid,
        unionid,
        nickname: '',
        avatarUrl: '',
        createdAt: Date.now()
      })
      user = { _id: add.id, openid, unionid, nickname: '', avatarUrl: '' }
    }

    // 签发 token（随机串，存 sessions，有效期 30 天）
    const token = crypto.randomBytes(24).toString('hex')
    await sessions.add({ token, openid, expire: Date.now() + 30 * 24 * 3600 * 1000 })

    return {
      code: 0,
      data: {
        token,
        openid,
        unionid: unionid || user.unionid || '',
        nickname: user.nickname || '',
        avatarUrl: user.avatarUrl || ''
      }
    }
  } catch (e) {
    return { code: 1, message: e.message || '登录失败' }
  }
}
