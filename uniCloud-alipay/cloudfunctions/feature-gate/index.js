'use strict'
/**
 * 功能开关（灰度限制）：
 * OPEN_AT 之前，只有白名单账号可以使用「导入数据」「上传头像」「备份/同步」。
 * 时间以服务器时间为准，客户端无法绕过；小程序（微信登录）不受限制。
 *
 * 配置见：uniCloud-alipay/cloudfunctions/common/gate-config/index.js
 */
const { config, isOpen, isAllowedAccount } = require('gate-config')

const db = uniCloud.database()
const sessions = db.collection('sessions')
const accounts = db.collection('accounts')

exports.main = async (event) => {
  // 到期后对所有账号开放
  if (isOpen()) return { code: 0, data: { allowed: true } }

  const token = String((event && event.token) || '')
  if (!token) return { code: 1, message: config.DENY_MESSAGE }

  const res = await sessions.where({ token }).get()
  const sess = res.data && res.data[0]
  if (!sess) return { code: 1, message: config.DENY_MESSAGE }
  if (sess.expire && sess.expire < Date.now()) return { code: 1, message: config.DENY_MESSAGE }
  // 小程序（微信登录）不受该灰度限制
  if (sess.openid || sess.type === 'wechat') return { code: 0, data: { allowed: true } }

  const acc = await accounts.where({ _id: sess.uid }).get()
  const user = acc.data && acc.data[0]
  if (!user || !isAllowedAccount(user.account)) return { code: 1, message: config.DENY_MESSAGE }

  return { code: 0, data: { allowed: true } }
}
