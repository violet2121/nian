'use strict'
/**
 * 灰度限制配置（云端唯一入口）
 *
 * 白名单账号不写在代码里：从云函数环境变量读取，避免公开仓库暴露管理员账号。
 *   环境变量名：ALLOW_ACCOUNTS（英文逗号分隔，可写多个）
 *   配置位置：uniCloud 控制台 → 云函数 → login 等 → 配置 → 环境变量
 *             （feature-gate / backup-data / restore-data 都要配一份）
 *
 * OPEN_AT 为空表示已对所有人开放，此时 ALLOW_ACCOUNTS 不参与判断。
 *
 * 修改后重新上传以下云函数即可生效：feature-gate / backup-data / restore-data
 * （HBuilderX 上传云函数时会自动带上它依赖的公共模块）
 *
 * 前端对应配置：src/config/restriction.ts（读 .env.local 的 VITE_ALLOW_ACCOUNTS）
 */
const envAccounts = String(process.env.ALLOW_ACCOUNTS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const config = {
  /**
   * 正式开放时间（东八区）。此时间之前只有 ALLOW_ACCOUNTS 里的账号可以操作。
   * 想立刻对所有人开放，保持空字符串 ''。
   */
  OPEN_AT: '',
  /** 灰度期白名单账号，不区分大小写（来自环境变量 ALLOW_ACCOUNTS） */
  ALLOW_ACCOUNTS: envAccounts,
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
