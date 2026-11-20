'use strict'
/**
 * 绑定账号云函数：给微信登录用户绑定一个邮箱/手机号账号。
 *
 * 前端调用：uniCloud.callFunction({ name: 'bind-account', data: { token, account, password } })
 *   - 账号不存在：用该密码创建账号并绑定当前微信
 *   - 账号已存在：校验密码通过后绑定（已绑定其他微信则拒绝）
 * 绑定成功后，账号密码登录与微信登录指向同一份数据。
 */
const crypto = require('crypto')
const db = uniCloud.database()
const accounts = db.collection('accounts')
const sessions = db.collection('sessions')
const users = db.collection('users')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^1[3-9]\d{9}$/
const PWD_RE = /^(?=.*[A-Za-z])(?=.*\d).{6,20}$/

function normalizeAccount(account) {
  const a = String(account || '').trim()
  return EMAIL_RE.test(a) ? a.toLowerCase() : a
}

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex')
}

/** IP 限流：每 IP 每分钟最多 limit 次 */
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

async function resolveSession(token) {
  if (!token) return null
  const res = await sessions.where({ token }).get()
  const s = res.data && res.data[0]
  if (!s) return null
  if (s.expire && s.expire < Date.now()) return null
  return s
}

/** 微信用户资料（用于给新账号补昵称头像） */
async function resolveWechatUser(openid) {
  const res = await users.where({ openid }).get()
  return (res.data && res.data[0]) || null
}

/**
 * 绑定功能暂时停用（前端入口已注释），实现保留在此。
 * 恢复时把下面的 exports.main 改回 exports.main = bindMain。
 */
async function bindMain(event, context) {
  if (!(await allowByIP(context, 'bind-account', 10))) {
    return { code: 1, message: '操作过于频繁，请稍后再试' }
  }

  const token = String((event && event.token) || '')
  const account = normalizeAccount(event && event.account)
  const password = String((event && event.password) || '')

  const sess = await resolveSession(token)
  if (!sess) return { code: 1, message: '登录已过期，请重新登录' }
  if (!sess.openid) return { code: 1, message: '当前已是账号登录，无需绑定' }

  if (!EMAIL_RE.test(account) && !PHONE_RE.test(account)) {
    return { code: 1, message: '请输入正确的邮箱或手机号' }
  }
  if (!PWD_RE.test(password)) {
    return { code: 1, message: '密码需 6-20 位，且同时包含数字和字母' }
  }

  const wx = await resolveWechatUser(sess.openid)
  const exist = await accounts.where({ account }).get()
  const user = exist.data && exist.data[0]

  // 已存在同名账号：校验密码后绑定
  if (user) {
    if (hashPassword(password, user.salt) !== user.hash) {
      return { code: 1, message: '账号或密码错误' }
    }
    if (user.openid && user.openid !== sess.openid) {
      return { code: 1, message: '该账号已绑定其他微信' }
    }
    const patch = { openid: sess.openid }
    if (!user.nickname && wx && wx.nickname) patch.nickname = wx.nickname
    if (!user.avatarUrl && wx && wx.avatarUrl) patch.avatarUrl = wx.avatarUrl
    await accounts.doc(user._id).update(patch)
    return { code: 0, data: { account, nickname: patch.nickname || user.nickname || '' } }
  }

  // 新账号：直接创建并绑定当前微信
  const salt = crypto.randomBytes(16).toString('hex')
  await accounts.add({
    account,
    type: account.includes('@') ? 'email' : 'phone',
    salt,
    hash: hashPassword(password, salt),
    nickname: (wx && wx.nickname) || '',
    avatarUrl: (wx && wx.avatarUrl) || '',
    openid: sess.openid,
    createdAt: Date.now()
  })

  return { code: 0, data: { account, nickname: (wx && wx.nickname) || '' } }
}

/** 入口暂时停用：直接返回未开放，避免旧版本客户端仍能绑定 */
exports.main = async () => ({ code: 1, message: '绑定功能暂未开放' })
