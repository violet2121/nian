
'use strict'
/**
 * 灰度限制配置（云端唯一入口）
 *
 * 修改本文件后，重新上传以下云函数即可生效：
 *   feature-gate / backup-data / restore-data
 * （HBuilderX 上传云函数时会自动带上它依赖的公共模块）
 *
 * 前端对应配置：src/config/restriction.ts（改完需重新发行前端）
 */
const config = {
  /**
   * 正式开放时间（东八区）。此时间之前只有 ALLOW_ACCOUNTS 里的账号可以操作。
   * 想立刻对所有人开放，把它改成空字符串 ''。  OPEN_AT: '2026-11-23T00:00:00+08:00',
   */
  OPEN_AT: '',
  /** 灰度期白名单账号，不区分大小写，可写多个 */
  ALLOW_ACCOUNTS: ['contact@example.com'],
  /** 被拦截时返回给前端的提示文案 */
  DENY_MESSAGE: '未知异常，请联系管理员'
}

/** 是否已到正式开放时间（OPEN_AT 为空或格式错误时按已开放处理） */
function isOpen() {
  if (!config.OPEN_AT) return true
  const at = new Date(config.OPEN_AT).getTime()
  if (isNaN(at)) return true
  return Date.now() >= at
}

/** 账号是否在灰度白名单内 */
function isAllowedAccount(account) {
  const a = String(account || '').trim().toLowerCase()
  if (!a) return false
  return config.ALLOW_ACCOUNTS.some((x) => String(x).trim().toLowerCase() === a)
}

module.exports = { config, isOpen, isAllowedAccount }
