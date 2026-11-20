'use strict'
/**
 * 云端备份：把前端整包 JSON 存到 backups 集合（按用户覆盖写）。
 *
 * 前端调用：uniCloud.callFunction({ name: 'backup-data', data: { token, payload } })
 * 限制：单份备份不超过 10MB，超过直接拒绝，避免把云数据库写爆。
 */
const db = uniCloud.database()
const sessions = db.collection('sessions')
const backups = db.collection('backups')
const { config, isOpen, isAllowedAccount } = require('gate-config')

const MAX_BYTES = 10 * 1024 * 1024
/** 内置演示账号的本地 token（与前端 stores/auth.ts 保持一致） */
const DEMO_TOKEN = 'demo-admin'

/** 灰度账号校验：以服务器时间为准，到期后对所有人开放 */
async function accountGate(sess) {
  if (isOpen()) return true
  // 小程序（微信登录）不受灰度限制
  if (sess && (sess.openid || sess.type === 'wechat')) return true
  if (!sess || !sess.uid) return false
  const res = await db.collection('accounts').where({ _id: sess.uid }).get()
  const user = res.data && res.data[0]
  return !!user && isAllowedAccount(user.account)
}

async function getSession(token) {
  if (!token) return null
  const res = await sessions.where({ token }).get()
  const s = res.data && res.data[0]
  if (!s) return null
  if (s.expire && s.expire < Date.now()) return null
  return s
}

/** IP 限流：每 IP 每分钟最多 limit 次，防止被刷备份 */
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
  if (!(await allowByIP(context, 'backup-data', 10))) {
    return { code: 1, message: '操作过于频繁，请稍后再试' }
  }
  const token = String((event && event.token) || '')
  const payload = typeof (event && event.payload) === 'string' ? event.payload : ''

  // 演示账号没有真实 session，单独给它一个公共备份位
  let owner = ''
  let sess = null
  if (token === DEMO_TOKEN) {
    owner = DEMO_TOKEN
  } else {
    sess = await getSession(token)
    if (!sess) return { code: 1, message: '登录已过期，请重新登录' }
    // 微信登录只有 openid，账号登录只有 uid，统一取一个用户标识
    owner = sess.uid || sess.openid
  }
  // 灰度限制：截止日期前仅允许指定账号
  if (!(await accountGate(sess))) return { code: 1, message: config.DENY_MESSAGE }
  if (!payload) return { code: 1, message: '没有可备份的数据' }

  const size = Buffer.byteLength(payload, 'utf8')
  if (size > MAX_BYTES) return { code: 1, message: '数据超过 10MB，已取消备份' }
  if (!owner) return { code: 1, message: '登录信息异常，请重新登录' }

  const now = Date.now()
  // 账号维度配额：同一用户每天最多备份 10 次（东八区自然日）
  const DAY_LIMIT = 10
  const day = new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10)
  const exist = await backups.where({ owner }).get()
  const row = exist.data && exist.data[0]
  const usedToday = row && row.day === day ? Number(row.dayCount) || 0 : 0
  if (usedToday >= DAY_LIMIT) {
    return { code: 1, message: `今日备份次数已达上限（${DAY_LIMIT} 次），明日再试` }
  }

  if (row) {
    await backups
      .doc(row._id)
      .update({ payload, size, updatedAt: now, day, dayCount: usedToday + 1 })
  } else {
    await backups.add({ owner, payload, size, updatedAt: now, day, dayCount: 1 })
  }

  return { code: 0, data: { size, updatedAt: now } }
}
