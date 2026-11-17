import type { ThemeTokens } from './types'
import { skins } from './skins'

/**
 * 预留：根据用户自定义三色（背景 bg / 主色 accent / 辅色 secondary）
 * 运行时派生完整 token 集。
 *
 * 首版不实现，仅保留接口与数据契约一致，后续「自定义皮肤」在此扩展。
 * 派生逻辑（明暗色阶、透明度阶、hair 色等）后续补齐。
 */
export function deriveTheme(bg: string, accent: string, secondary: string): ThemeTokens {
  const base = skins.warm
  return {
    ...base,
    bg,
    accent,
    secondary
    // accentDeep / secondaryDeep / accentSoft 等由色阶函数派生（待实现）
  }
}
