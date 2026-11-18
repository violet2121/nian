import { defineStore } from 'pinia'
import { skins, skinMeta } from '@/theme/skins'
import { applyCssVars, cssVarStyle } from '@/theme/apply'
import type { SkinId, ThemeTokens } from '@/theme/types'

const STORAGE_KEY = 'nian-theme'

interface State {
  skin: SkinId
}

/**
 * 主题层：状态 { skin }，getter tokens，action setSkin。
 * 持久化 uni.setStorageSync；换肤时注入 CSS 变量（H5/App）。
 */
export const useThemeStore = defineStore('theme', {
  state: (): State => ({
    skin: 'warm'
  }),
  getters: {
    tokens(state): ThemeTokens {
      return skins[state.skin]
    },
    skinLabel(state): string {
      return skinMeta[state.skin].label
    },
    /** 小程序端绑在页面根节点的内联变量串（H5/App 由 :root 注入接管） */
    varStyle(): string {
      return cssVarStyle(this.tokens)
    }
  },
  actions: {
    /** 启动时恢复并应用皮肤 */
    init() {
      this.restore()
      applyCssVars(this.tokens)
    },
    setSkin(skin: SkinId) {
      if (this.skin === skin) return
      this.skin = skin
      try {
        uni.setStorageSync(STORAGE_KEY, skin)
      } catch (e) {
        /* ignore */
      }
      applyCssVars(this.tokens)
    },
    restore() {
      try {
        const saved = uni.getStorageSync(STORAGE_KEY)
        if (saved === 'warm' || saved === 'whiteGold') {
          this.skin = saved
        }
      } catch (e) {
        /* ignore */
      }
    }
  }
})
