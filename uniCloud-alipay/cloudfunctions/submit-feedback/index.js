'use strict'
/**
 * 留言反馈云函数：把用户反馈写入「feedbacks」集合。
 * 前端调用：uniCloud.callFunction({ name: 'submit-feedback', data: { content, contact?, token? } })
 *   token 可选：传了则把反馈关联到对应用户（openid）
 */
const db = uniCloud.database()
const feedbacks = db.collection('feedbacks')
const sessions = db.collection('sessions')

/** IP 限流：每 IP 每分钟最多 limit 次，防止刷反馈 */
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
  if (!(await allowByIP(context, 'submit-feedback', 5))) {
    return { code: 1, message: '提交过于频繁，请稍后再试' }
  }
  const { content, contact = '', token = '' } = event || {}
  if (!content || !content.trim()) return { code: 1, message: '反馈内容不能为空' }

  // 可选：通过 token 关联用户
  let openid = ''
  if (token) {
    const res = await sessions.where({ token, expire: db.command.gt(Date.now()) }).get()
    if (res.data && res.data.length) openid = res.data[0].openid
  }

  const add = await feedbacks.add({
    openid,
    content: content.trim(),
    contact: (contact || '').trim(),
    createdAt: Date.now()
  })

  return { code: 0, data: { id: add.id } }
}
