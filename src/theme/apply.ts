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
 * 将 token 注入为 CSS 变量（仅 H5 有可操作的 :root）。
 * App 端逻辑层没有 document，注入只能靠页面根节点的 :style='theme.varStyle'；
 * 小程序端 CSS 变量支持不可靠，同样用内联绑定兜底。
 */
export function applyCssVars(tokens: ThemeTokens) {
  // #ifdef H5
  if (typeof document === 'undefined' || !document.documentElement) return
  const root = document.documentElement
  KEYS.forEach((k) => {
    root.style.setProperty(VAR_PREFIX + k, tokens[k])
  })
  // #endif
}

/**
 * 生成内联 CSS 变量声明串，如 `--n-bg:#FBF5EA;--n-text:#333`。
 * 微信小程序没有 document，无法写 :root，改为把变量绑在页面根节点上，
 * 由 WXSS 的自定义属性继承下发到所有子节点。
 */
export function cssVarStyle(tokens: ThemeTokens): string {
  return KEYS.map((k) => `${VAR_PREFIX}${k}:${tokens[k]}`).join(';')
}

/** 生成 CSS 变量引用，如 var(--n-text) */
export function cssVar(key: keyof ThemeTokens): string {
  return `var(${VAR_PREFIX}${key})`
}
