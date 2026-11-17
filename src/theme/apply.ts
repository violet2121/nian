import type { ThemeTokens } from './types'

const VAR_PREFIX = '--n-'

const KEYS: (keyof ThemeTokens)[] = [
  'bg',
  'surface',
  'text',
  'textDim',
  'textFaint',
  'textOnAccent',
  'accent',
  'accentDeep',
  'accentSoft',
  'accentDim',
  'accentHair',
  'secondary',
  'secondaryDeep',
  'secondaryDim',
  'danger',
  'dangerDim',
  'border',
  'track',
  'shadow',
  'fontFamily',
  'fontDisplay',
  'radius'
]

/**
 * 将 token 注入为 CSS 变量（H5 / App-webview 生效）。
 * 小程序端 CSS 变量支持不可靠，组件内需用 :style 内联绑定兜底。
 */
export function applyCssVars(tokens: ThemeTokens) {
  // #ifdef H5 || APP-PLUS
  const root = document.documentElement
  KEYS.forEach((k) => {
    root.style.setProperty(VAR_PREFIX + k, tokens[k])
  })
  // #endif
}

/** 生成 CSS 变量引用，如 var(--n-text) */
export function cssVar(key: keyof ThemeTokens): string {
  return `var(${VAR_PREFIX}${key})`
}
