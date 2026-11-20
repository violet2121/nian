'use strict'
/**
 * 读取当前用户云端备份的元信息（时间、大小），不返回备份内容。
 * 登录后由前端调用，用于展示「上次备份时间」，避免把整包数据拉下来。
 */
const db = uniCloud.database()
const sessions = db.collection('sessions')
const backups = db.collection('backups')
const DEMO_TOKEN = 'demo-admin'

exports.main = async (event) => {
  const token = String((event && event.token) || '')
  if (!token) return { code: 1, message: '请先登录' }

  let owner = ''
  if (token === DEMO_TOKEN) {
    owner = DEMO_TOKEN
  } else {
    const res = await sessions.where({ token }).get()
    const sess = res.data && res.data[0]
    if (!sess || (sess.expire && sess.expire < Date.now())) {
      return { code: 1, message: '登录已过期，请重新登录' }
    }
    owner = sess.uid || sess.openid
  }
  if (!owner) return { code: 1, message: '登录信息异常，请重新登录' }

  const found = await backups.where({ owner }).get()
  const row = found.data && found.data[0]
  if (!row) return { code: 0, data: { updatedAt: 0, size: 0 } }
  return { code: 0, data: { updatedAt: row.updatedAt || 0, size: row.size || 0 } }
}
