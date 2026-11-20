'use strict'
/**
 * 更新用户资料云函数：更新昵称 / 头像。
 * 前端调用：uniCloud.callFunction({ name: 'update-profile', data: { token, nickname, avatarUrl } })
 *   avatarUrl 为 uniCloud 云存储的 fileID（由前端 uniCloud.uploadFile 上传后得到）
 *
 * 同时支持两种会话：
 *   - 微信登录：sessions.openid → users 集合
 *   - 账号登录：sessions.uid    → accounts 集合
 */
const db = uniCloud.database()
const users = db.collection('users')
const accounts = db.collection('accounts')
const sessions = db.collection('sessions')

/** 用 token 换会话（不存在或已过期返回 null） */
async function resolveSession(token) {
  if (!token) return null
  const res = await sessions.where({ token }).get()
  const s = res.data && res.data[0]
  if (!s) return null
  if (s.expire && s.expire < Date.now()) return null
  return s
}

exports.main = async (event) => {
  const { token, nickname, avatarUrl } = event || {}
  const sess = await resolveSession(token)
  if (!sess) return { code: 1, message: '未登录或登录已过期' }

  const patch = {}
  if (typeof nickname === 'string' && nickname.trim()) patch.nickname = nickname.trim()
  if (typeof avatarUrl === 'string' && avatarUrl) patch.avatarUrl = avatarUrl
  if (!Object.keys(patch).length) return { code: 1, message: '无可更新字段' }

  if (sess.uid) {
    await accounts.doc(sess.uid).update(patch)
    return { code: 0, data: { uid: sess.uid, ...patch } }
  }
  if (sess.openid) {
    await users.where({ openid: sess.openid }).update(patch)
    // 已绑定账号时同步一份，避免账号密码登录看到旧昵称/头像
    const accRes = await accounts.where({ openid: sess.openid }).get()
    const acc = accRes.data && accRes.data[0]
    if (acc) await accounts.doc(acc._id).update(patch)
    return { code: 0, data: { openid: sess.openid, ...patch } }
  }
  return { code: 1, message: '未登录或登录已过期' }
}
