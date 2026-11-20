/**
 * 微信登录接口封装（走 uniCloud 云函数）。
 * 前端只负责拿 code / 传 code，真正与微信服务器交互（AppSecret 换取 openid/unionid）
 * 全部由云函数完成。
 */
import { cloudCall, cloudUpload, resolveFileUrl } from '@/utils/cloud'
import { compressAvatar } from '@/utils/image'
import { WX_LOGIN_CONFIG } from '@/config'
import type { LoginPlatform } from '@/logic/auth'

/** 云函数签发的登录态 */
export interface WechatSession {
  token: string
  openid: string
  unionid?: string
  /** 后端可顺带返回用户资料 */
  nickname?: string
  avatarUrl?: string
}

export interface WechatUserProfile {
  /** 微信登录用户 */
  openid?: string
  /** 账号登录用户 */
  uid?: string
  /** 已绑定的账号（邮箱/手机号），未绑定为空 */
  account?: string
  /** 是否已绑定账号 */
  bound?: boolean
  nickname: string
  avatarUrl: string
  unionid?: string
}

/** 普通账号（邮箱/手机号）注册/登录返回的登录态 */
export interface AccountSession {
  token: string
  uid: string
  account: string
  nickname?: string
}

/** 用授权 code 向后端换取登录态（token + openid） */
export function codeToSession(platform: LoginPlatform, code: string): Promise<WechatSession> {
  return cloudCall<WechatSession>(WX_LOGIN_CONFIG.cloud.login, { platform, code })
}

/** 拉取当前登录用户资料 */
export function fetchProfile(token: string): Promise<WechatUserProfile> {
  return cloudCall<WechatUserProfile>(WX_LOGIN_CONFIG.cloud.getProfile, { token })
}

/** 更新用户资料（昵称 + 头像 fileID） */
export function updateProfile(
  token: string,
  profile: { nickname: string; avatarUrl: string }
): Promise<WechatUserProfile> {
  return cloudCall<WechatUserProfile>(WX_LOGIN_CONFIG.cloud.updateProfile, {
    token,
    ...profile
  })
}

/** 普通账号注册（邮箱/手机号，后端查重） */
export function registerAccount(account: string, password: string): Promise<AccountSession> {
  return cloudCall<AccountSession>(WX_LOGIN_CONFIG.cloud.register, { account, password })
}

/** 普通账号密码登录 */
export function loginWithPassword(account: string, password: string): Promise<AccountSession> {
  return cloudCall<AccountSession>(WX_LOGIN_CONFIG.cloud.passwordLogin, { account, password })
}

/** 微信用户绑定账号（账号不存在则创建并绑定） */
export function bindAccount(
  token: string,
  account: string,
  password: string
): Promise<{ account: string; nickname?: string }> {
  return cloudCall('bind-account', { token, account, password })
}

/** 修改密码：校验原密码后更新 */
export function changePassword(
  token: string,
  oldPassword: string,
  newPassword: string
): Promise<{ account: string }> {
  return cloudCall('change-password', { token, oldPassword, newPassword })
}

/**
 * 上传头像文件到 uniCloud 云存储，返回 fileID（持久引用）。
 * 微信 chooseAvatar 拿到的 avatarUrl 是临时文件，会过期，必须上传云存储。
 * 上传前统一压缩到 200KB 以内，避免占满云存储配额。
 */
export async function uploadAvatar(filePath: string, token = ''): Promise<string> {
  // 灰度限制：由云函数按服务器时间与账号校验
  await cloudCall('feature-gate', { token })
  const src = await compressAvatar(filePath)
  return cloudUpload(src, 'avatars')
}

/** 把头像 fileID 转成可展示的 URL（云端 fileID 不能直接给 <image>） */
export function resolveAvatar(fileID: string): Promise<string> {
  return resolveFileUrl(fileID)
}
