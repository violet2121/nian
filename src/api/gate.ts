import { cloudCall } from '@/utils/cloud'
import { DENY_MESSAGE, isAllowedAccount, localCutoffMs } from '@/config/restriction'

/**
 * 灰度开关：备份 / 同步 / 导入 / 上传头像前调用。
 * - 小程序端不受限制，直接放行
 * - 本地时间早于 LOCAL_CUTOFF 且不是白名单账号：本地直接拦截
 * - 其余交给云函数按服务器时间判断（见 common/gate-config）
 */
export async function checkFeature(token: string, account = ''): Promise<void> {
  // #ifdef MP-WEIXIN
  return
  // #endif
  // #ifndef MP-WEIXIN
  if (Date.now() < localCutoffMs() && !isAllowedAccount(account)) {
    throw new Error(DENY_MESSAGE)
  }
  await cloudCall('feature-gate', { token })
  // #endif
}
