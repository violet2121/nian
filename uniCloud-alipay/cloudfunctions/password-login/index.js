'use strict'
/**
 * 普通账号密码登录云函数（邮箱 / 手机号）。
 *
 * 前端调用：uniCloud.callFunction({ name: 'password-login', data: { account, password } })
 * 校验通过后签发 token（与微信登录共用 sessions 集合）。
 */
const crypto = require('crypto')
const db = uniCloud.database()
const accounts = db.collection('accounts')
const sessions = db.collection('sessions')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function normalizeAccount(account) {
  const a = String(account || '').trim()
  return EMAIL_RE.test(a) ? a.toLowerCase() : a
}

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex')
}

/** IP 限流：每 IP 每分钟最多 limit 次，兼作密码暴力破解防护 */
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
  if (!(await allowByIP(context, 'password-login', 10))) {
    return { code: 1, message: '尝试过于频繁，请 1 分钟后再试' }
  }
  const account = normalizeAccount(event && event.account)
  const password = String((event && event.password) || '')

  if (!account || !password) return { code: 1, message: '请输入账号和密码' }

  const exist = await accounts.where({ account }).get()
  const user = exist.data && exist.data[0]
  // 账号不存在与密码错误分开提示，方便用户判断是去注册还是找回密码
  if (!user) return { code: 1, message: '账号未注册，请先注册' }

  const hash = hashPassword(password, user.salt)
  if (hash !== user.hash) return { code: 1, message: '账号或密码错误' }

  const token = crypto.randomBytes(24).toString('hex')
  await sessions.add({ token, uid: user._id, type: 'account', expire: Date.now() + 30 * 24 * 3600 * 1000 })

  return { code: 0, data: { token, uid: user._id, account, nickname: user.nickname || '' } }
}
