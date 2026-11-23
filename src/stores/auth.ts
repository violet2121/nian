import { defineStore } from 'pinia'
import { detectPlatform, parseCallbackQuery, type LoginPlatform } from '@/logic/auth'
import {
  codeToSession,
  fetchProfile,
  updateProfile,
  uploadAvatar,
  resolveAvatar,
  registerAccount,
  loginWithPassword,
  bindAccount as bindAccountApi,
  changePassword as changePasswordApi,
  type WechatSession,
  type AccountSession
} from '@/api/auth'
import { toast } from '@/utils/ui'
import { checkFeature } from '@/api/gate'
import { DENY_MESSAGE } from '@/config/restriction'
import { toLocalAvatarUrl } from '@/utils/image'

const STORAGE_KEY = 'nian-auth'
/** 内置演示账号 token（本地登录态，不参与云端同步） */
const DEMO_TOKEN = 'demo-admin'

interface State {
  token: string
  openid: string
  account: string
  nickname: string
  avatarUrl: string
  avatarFileId: string
  unionid: string
  platform: LoginPlatform | ''
  logging: boolean
}

/**
 * 登录态 store：只保存会话与资料，不干预首屏（无登录门）。
 * 微信登录与账号（邮箱/手机号）登录共用同一份 token 会话。
 */
export const useAuthStore = defineStore('auth', {
  state: (): State => ({
    token: '',
    openid: '',
    account: '',
    nickname: '',
    avatarUrl: '',
    avatarFileId: '',
    unionid: '',
    platform: '',
    logging: false
  }),
  getters: {
    loggedIn: (s) => !!s.token,
    /** 是否内置演示账号 admin */
    isDemo: (s) => s.token === DEMO_TOKEN,
    displayName: (s) => s.nickname || s.account || '未登录'
  },
  actions: {
    /** 启动时恢复登录态，并尝试消费 H5 扫码重定向回来的 token */
    init() {
      // 头像只在登录 / 修改头像时向服务器取，启动时直接用本地缓存，不请求云端
      this.restore()
      this.consumeCallback()
    },

    /**
     * 登录时以服务器资料为准同步头像：
     * fileID 变化才重新换链接；同一张图且本地缓存可用（data URL）时直接复用，
     * 避免刷新后临时链接过期导致头像丢失。
     */
    async syncAvatarFromServer(fileId: string) {
      if (!fileId) {
        // 服务器没有头像时保留本地缓存（多数是上次上传失败，清掉等于让用户白改一次）
        if (!this.avatarUrl) this.avatarFileId = ''
        this.persist()
        return
      }
      const changed = fileId !== this.avatarFileId
      this.avatarFileId = fileId
      if (!changed && /^data:/.test(this.avatarUrl)) return
      const url = await resolveAvatar(fileId)
      if (url) {
        this.avatarUrl = url
        this.persist()
      }
    },

    /** 按平台发起登录 */
    async login() {
      if (this.logging) return
      this.logging = true
      try {
        const platform = detectPlatform()
        const code = await this.acquireCode()
        const session = await codeToSession(platform, code)
        this.applySession(session)
        // 登录是唯一从服务器拉取头像的时机
        await this.fetchProfileSafe()
        toast('登录成功')
      } catch (e: any) {
        toast(e?.message || '登录失败，请重试')
      } finally {
        this.logging = false
      }
    },

    /**
     * 平台差异：小程序 / App 通过 uni.login 获取 code；
     * H5 不在这里拿 code（走扫码回调，见 consumeCallback）。
     * 平台分支用条件编译，避免运行时判断。
     */
    acquireCode(): Promise<string> {
      // #ifdef MP-WEIXIN
      return new Promise<string>((resolve, reject) => {
        uni.login({
          provider: 'weixin',
          success: (res) => {
            if (res.code) resolve(res.code)
            else reject(new Error('获取登录凭证失败'))
          },
          fail: () => reject(new Error('已取消微信登录'))
        })
      })
      // #endif
      // #ifdef APP-PLUS
      // TODO: App 端需在 manifest 原生 SDK 配置微信开放平台「移动应用」信息，
      //       否则 uni.login({ provider: 'weixin' }) 会直接失败。
      return new Promise<string>((resolve, reject) => {
        uni.login({
          provider: 'weixin',
          success: (res: any) => {
            if (res.code) return resolve(res.code)
            const ar = res.authResult || {}
            if (ar.code) return resolve(ar.code)
            reject(new Error('获取登录凭证失败'))
          },
          fail: () => reject(new Error('已取消微信登录'))
        })
      })
      // #endif
      // #ifdef H5
      return Promise.reject(new Error('H5 请使用扫码登录'))
      // #endif
    },

    /** 内置演示账号（admin / admin）：仅本地登录态，不请求云端 */
    demoLogin() {
      this.token = DEMO_TOKEN
      this.openid = ''
      this.account = 'admin'
      this.nickname = '演示账号'
      this.avatarUrl = ''
      this.avatarFileId = ''
      this.unionid = ''
      this.platform = detectPlatform()
      this.persist()
    },

    /** H5 扫码重定向回来后，从 URL / 启动参数消费 token */
    consumeCallback() {
      // #ifdef H5
      const q = parseCallbackQuery()
      if (!q) return
      this.token = q.token || ''
      this.openid = q.openid || ''
      this.nickname = q.nickname || this.nickname
      this.avatarUrl = q.avatarUrl || this.avatarUrl
      this.unionid = q.unionid || this.unionid
      this.platform = 'h5'
      if (this.token) {
        this.persist()
        // 扫码回调等同一次登录，从服务器同步一次资料
        this.fetchProfileSafe()
      }
      // #endif
    },

    applySession(session: WechatSession) {
      this.token = session.token
      this.openid = session.openid
      this.account = ''
      if (session.unionid) this.unionid = session.unionid
      if (session.nickname) this.nickname = session.nickname
      this.platform = detectPlatform()
      this.persist()
    },

    /** 普通账号注册（邮箱/手机号），成功后直接进入登录态 */
    async register(account: string, password: string) {
      const s = await registerAccount(account, password)
      this.applyAccountSession(s)
      await this.fetchProfileSafe()
    },

    /** 普通账号密码登录 */
    async passwordLogin(account: string, password: string) {
      const s = await loginWithPassword(account, password)
      this.applyAccountSession(s)
      await this.fetchProfileSafe()
    },

    applyAccountSession(s: AccountSession) {
      const sameAccount = !!this.account && this.account === s.account
      this.token = s.token
      this.openid = ''
      this.account = s.account
      this.nickname = s.nickname || ''
      // 同一账号重新登录时保留本地头像缓存，换账号才清空
      if (!sameAccount) {
        this.avatarUrl = ''
        this.avatarFileId = ''
      }
      this.unionid = ''
      this.platform = detectPlatform()
      this.persist()
    },

    async fetchProfileSafe() {
      if (!this.token || this.isDemo) return
      try {
        const p = await fetchProfile(this.token)
        if (p.nickname) this.nickname = p.nickname
        // 微信登录用户可能已绑定账号，记录一下用于设置页展示
        if (p.account) this.account = p.account
        if (p.unionid) this.unionid = p.unionid
        // 登录时以服务器头像为准；同一 fileID 且本地有 data URL 缓存时直接复用
        await this.syncAvatarFromServer(p.avatarUrl || '')
        this.persist()
      } catch (e) {
        /* 资料拉取失败不阻断登录，头像保留本地缓存 */
      }
    },

    /** 微信登录用户绑定账号（账号不存在则创建并绑定） */
    async bindAccount(account: string, password: string) {
      const r = await bindAccountApi(this.token, account, password)
      if (r.account) this.account = r.account
      if (r.nickname) this.nickname = r.nickname
      this.persist()
    },

    /** 修改密码：先校验原密码 */
    async changePassword(oldPassword: string, newPassword: string) {
      await changePasswordApi(this.token, oldPassword, newPassword)
    },

    /**
     * 保存头像昵称（小程序 chooseAvatar / nickname 输入后调用）。
     * 本地立即生效，异步尝试同步后端；微信头像临时路径需上传换取持久 URL。
     */
    async saveProfile(nickname: string, avatarUrl: string) {
      // 灰度限制：改头像会触发云端上传，先按服务器时间+账号校验
      if (avatarUrl) {
        try {
          await checkFeature(this.token, this.account)
        } catch (e: any) {
          toast(e?.message || DENY_MESSAGE)
          return
        }
      }
      this.nickname = nickname
      if (avatarUrl) {
        // H5 选图拿到的是 blob: 临时地址，刷新即失效。
        // 先压缩成 data URL 落本地缓存，保证刷新后头像还在；上传云端只是额外备份。
        const local = await toLocalAvatarUrl(avatarUrl)
        this.avatarUrl = local || avatarUrl
        this.avatarFileId = ''
      }
      this.persist()
      toast('资料已保存')
      // 等待上传完成再返回，避免刷新页面时 fileID 还没写进缓存
      await this.syncProfileSafe(avatarUrl)
    },

    /** 同步资料到后端；后端未配置或同步失败时静默跳过（本地已保存） */
    async syncProfileSafe(avatarUrl: string) {
      if (!this.token || this.isDemo) return
      try {
        let fileId = this.avatarFileId
        if (avatarUrl) {
          fileId = await uploadAvatar(avatarUrl, this.token)
          this.avatarFileId = fileId
          // fileID 可能是 cloud:// 形式，需换成可展示的临时链接再交给 <image>
          // 本地已有 data URL 时保留本地地址，不受临时链接过期影响
          const shown = await resolveAvatar(fileId)
          if (shown && !/^data:/.test(this.avatarUrl)) this.avatarUrl = shown
          this.persist()
        }
        await updateProfile(this.token, { nickname: this.nickname, avatarUrl: fileId })
      } catch (e: any) {
        const msg = String(e?.message || '')
        // 本地已用 data URL 保存成功时不打扰用户（头像不会丢，云端同步失败可忽略）
        if (avatarUrl && !/^data:/.test(this.avatarUrl)) {
          toast(`头像上传失败：${msg || '请稍后重试'}`)
        } else if (msg.includes(DENY_MESSAGE)) {
          toast(msg)
        }
      }
    },

    logout() {
      this.token = ''
      this.openid = ''
      this.account = ''
      this.nickname = ''
      this.avatarUrl = ''
      this.avatarFileId = ''
      this.unionid = ''
      this.platform = ''
      this.persist()
    },

    persist() {
      try {
        uni.setStorageSync(STORAGE_KEY, {
          token: this.token,
          openid: this.openid,
          account: this.account,
          nickname: this.nickname,
          avatarUrl: this.avatarUrl,
          avatarFileId: this.avatarFileId,
          unionid: this.unionid,
          platform: this.platform
        })
      } catch (e) {
        /* ignore */
      }
    },

    restore() {
      try {
        const d = uni.getStorageSync(STORAGE_KEY)
        if (d) {
          this.token = d.token || ''
          this.openid = d.openid || ''
          this.account = d.account || ''
          this.nickname = d.nickname || ''
          this.avatarUrl = d.avatarUrl || ''
          this.avatarFileId = d.avatarFileId || ''
          // 微信临时文件路径重启后失效，清掉；本地缓存为 data URL 时不受影响
          if (/^(wxfile:|blob:|http:\/\/tmp|https?:\/\/tmp)/.test(this.avatarUrl)) this.avatarUrl = ''
          this.unionid = d.unionid || ''
          this.platform = d.platform || ''
        }
      } catch (e) {
        /* ignore */
      }
    }
  }
})
