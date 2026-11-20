/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-20 02:48:57
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-20 02:56:18
 * @FilePath: /nian/code/uniCloud-alipay/cloudfunctions/restore-data/index.js
 * @Description: 
 */
'use strict'
/**
 * 云端恢复：读取当前用户的备份包。
 *
 * 前端调用：uniCloud.callFunction({ name: 'restore-data', data: { token } })
 * 返回 data.payload 为完整的备份 JSON 字符串，由前端 parseBackup 校验后覆盖本地。
 */
const db = uniCloud.database()
const sessions = db.collection('sessions')
const backups = db.collection('backups')
const { config, isOpen, isAllowedAccount } = require('gate-config')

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

/** IP 限流：每 IP 每分钟最多 limit 次，防止被刷读备份 */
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
  if (!(await allowByIP(context, 'restore-data', 20))) {
    return { code: 1, message: '操作过于频繁，请稍后再试' }
  }
  const token = String((event && event.token) || '')
  if (!token) return { code: 1, message: '请先登录' }

  let owner = ''
  let sess = null
  if (token === DEMO_TOKEN) {
    owner = DEMO_TOKEN
  } else {
    const res = await sessions.where({ token }).get()
    const s = res.data && res.data[0]
    if (!s || (s.expire && s.expire < Date.now())) {
      return { code: 1, message: '登录已过期，请重新登录' }
    }
    sess = s
    owner = s.uid || s.openid
  }
  // 灰度限制：截止日期前仅允许指定账号
  if (!(await accountGate(sess))) return { code: 1, message: config.DENY_MESSAGE }
  if (!owner) return { code: 1, message: '登录信息异常，请重新登录' }

  const found = await backups.where({ owner }).get()
  const row = found.data && found.data[0]
  if (!row) return { code: 1, message: '云端还没有备份' }

  return { code: 0, data: { payload: row.payload, updatedAt: row.updatedAt || 0 } }
}
