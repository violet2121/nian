'use strict'
/**
 * 获取用户资料云函数：用 token 校验登录态后返回用户资料。
 * 前端调用：uniCloud.callFunction({ name: 'get-profile', data: { token } })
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
  const { token } = event || {}
  const sess = await resolveSession(token)
  if (!sess) return { code: 1, message: '未登录或登录已过期' }

  // 普通账号登录
  if (sess.uid) {
    const res = await accounts.doc(sess.uid).get()
    const u = res.data && res.data[0]
    if (!u) return { code: 1, message: '用户不存在' }
    return {
      code: 0,
      data: {
        uid: u._id,
        account: u.account || '',
        bound: true,
        nickname: u.nickname || '',
        avatarUrl: u.avatarUrl || '',
        unionid: ''
      }
    }
  }

  // 微信登录：顺带查一次是否绑定账号（设置页据此决定弹绑定框还是改密框）
  if (sess.openid) {
    const res = await users.where({ openid: sess.openid }).get()
    if (!res.data || !res.data.length) return { code: 1, message: '用户不存在' }
    const u = res.data[0]
    const accRes = await accounts.where({ openid: sess.openid }).get()
    const acc = accRes.data && accRes.data[0]
    return {
      code: 0,
      data: {
        openid: u.openid,
        account: (acc && acc.account) || '',
        bound: !!acc,
        nickname: u.nickname || (acc && acc.nickname) || '',
        avatarUrl: u.avatarUrl || (acc && acc.avatarUrl) || '',
        unionid: u.unionid || ''
      }
    }
  }

  return { code: 1, message: '未登录或登录已过期' }
}
