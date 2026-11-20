'use strict'
/**
 * 修改密码云函数：校验原密码后更新为新的加盐哈希。
 *
 * 前端调用：uniCloud.callFunction({ name: 'change-password', data: { token, oldPassword, newPassword } })
 * 支持两种会话：
 *   - 账号登录：sessions.uid → accounts._id
 *   - 微信登录：sessions.openid → accounts.openid（需先绑定账号）
 */
const crypto = require('crypto')
const db = uniCloud.database()
const sessions = db.collection('sessions')
const accounts = db.collection('accounts')

const PWD_RE = /^(?=.*[A-Za-z])(?=.*\d).{6,20}$/

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex')
}

/** 用 token 换会话（不存在或已过期返回 null） */
async function resolveSession(token) {
  if (!token) return null
  const res = await sessions.where({ token }).get()
  const s = res.data && res.data[0]
  if (!s) return null
  if (s.expire && s.expire < Date.now()) return null
  return s
}

/** 找到会话对应的账号文档 */
async function resolveAccount(sess) {
  if (sess.uid) {
    const res = await accounts.doc(sess.uid).get()
    return (res.data && res.data[0]) || null
  }
  if (sess.openid) {
    const res = await accounts.where({ openid: sess.openid }).get()
    return (res.data && res.data[0]) || null
  }
  return null
}

exports.main = async (event) => {
  const token = String((event && event.token) || '')
  const oldPassword = String((event && event.oldPassword) || '')
  const newPassword = String((event && event.newPassword) || '')

  const sess = await resolveSession(token)
  if (!sess) return { code: 1, message: '登录已过期，请重新登录' }

  const user = await resolveAccount(sess)
  if (!user) return { code: 1, message: '当前微信还没有绑定账号' }

  if (!oldPassword || !newPassword) return { code: 1, message: '请输入原密码和新密码' }
  if (!PWD_RE.test(newPassword)) {
    return { code: 1, message: '新密码需 6-20 位，且同时包含数字和字母' }
  }
  if (hashPassword(oldPassword, user.salt) !== user.hash) {
    return { code: 1, message: '原密码不正确' }
  }
  if (oldPassword === newPassword) {
    return { code: 1, message: '新密码不能与原密码相同' }
  }

  const salt = crypto.randomBytes(16).toString('hex')
  await accounts.doc(user._id).update({ salt, hash: hashPassword(newPassword, salt) })

  return { code: 0, data: { account: user.account || '' } }
}
