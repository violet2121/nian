'use strict'
/**
 * 普通账号注册云函数（邮箱 / 手机号，不做验证码，仅系统查重）。
 *
 * 前端调用：uniCloud.callFunction({ name: 'register', data: { account, password } })
 *   account:  邮箱或手机号（邮箱会统一转小写）
 *   password: 6-20 位，需同时包含数字和字母
 *
 * 密码加盐哈希后存库（明文不落库）。账号存「accounts」集合，登录态存「sessions」集合。
 */
const crypto = require('crypto')
const db = uniCloud.database()
const accounts = db.collection('accounts')
const sessions = db.collection('sessions')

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

/** IP 限流：每 IP 每分钟最多 limit 次，防止批量注册 */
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
  if (!(await allowByIP(context, 'register', 5))) {
    return { code: 1, message: '注册过于频繁，请稍后再试' }
  }
  const account = normalizeAccount(event && event.account)
  const password = String((event && event.password) || '')

  if (!EMAIL_RE.test(account) && !PHONE_RE.test(account)) {
    return { code: 1, message: '请输入正确的邮箱或手机号' }
  }
  if (!PWD_RE.test(password)) {
    return { code: 1, message: '密码需 6-20 位，且同时包含数字和字母' }
  }

  // 系统查重
  const exist = await accounts.where({ account }).get()
  if (exist.data && exist.data.length) {
    return { code: 1, message: '该账号已注册，请直接登录' }
  }

  const salt = crypto.randomBytes(16).toString('hex')
  const hash = hashPassword(password, salt)
  const add = await accounts.add({
    account,
    type: account.includes('@') ? 'email' : 'phone',
    salt,
    hash,
    nickname: '',
    createdAt: Date.now()
  })

  // 签发 token（30 天有效）
  const token = crypto.randomBytes(24).toString('hex')
  await sessions.add({ token, uid: add.id, type: 'account', expire: Date.now() + 30 * 24 * 3600 * 1000 })

  return { code: 0, data: { token, uid: add.id, account, nickname: '' } }
}
