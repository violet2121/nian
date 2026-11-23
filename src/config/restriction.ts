/**
 * 灰度限制配置（前端唯一入口）
 *
 * 修改后需要重新发行前端才会生效。
 * 云端对应配置：uniCloud-alipay/cloudfunctions/common/gate-config/index.js
 * （云端判断以服务器时间为准，这里只是本地提前拦截，避免白发请求）
 *
 * 白名单账号来自 .env.local 的 VITE_ALLOW_ACCOUNTS，仓库里不出现真实账号。
 */
import { ALLOW_ACCOUNTS } from '@/config'

export { ALLOW_ACCOUNTS }

/**
 * 本地拦截截止时间（东八区）。
 * 在此时间之前，只有 ALLOW_ACCOUNTS 里的账号可以操作导入 / 备份 / 同步 / 上传头像。
 * 想关闭本地拦截，把它改成空字符串 ''。
 */
export const LOCAL_CUTOFF = '2026-11-23T00:00:00+08:00'

/** 被拦截时的提示文案 */
export const DENY_MESSAGE = '未知异常，请联系管理员'

/** 本地拦截截止时间戳；未配置或格式错误时返回 0（不拦截） */
export function localCutoffMs(): number {
  if (!LOCAL_CUTOFF) return 0
  const t = new Date(LOCAL_CUTOFF).getTime()
  return isNaN(t) ? 0 : t
}

/** 账号是否在灰度白名单内 */
export function isAllowedAccount(account: string): boolean {
  const a = String(account || '').trim().toLowerCase()
  if (!a) return false
  return ALLOW_ACCOUNTS.some((x) => String(x).trim().toLowerCase() === a)
}
