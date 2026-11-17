/**
 * 语义化主题 token 接口。
 * 颜色不写死为 Tailwind 颜色类（编译期不可变），而是运行时注入 CSS 变量，
 * 以便后续支持「用户自定义三色」动态换肤。
 */
export interface ThemeTokens {
  /** 页面主背景 */
  bg: string
  /** 卡片/浮层表面 */
  surface: string
  /** 主文字 */
  text: string
  /** 次级文字 */
  textDim: string
  /** 弱化文字（眉题、辅助说明） */
  textFaint: string
  /** 强调色上的文字（按钮/气泡内） */
  textOnAccent: string
  /** 主色 */
  accent: string
  /** 主色深 */
  accentDeep: string
  /** 主色浅/高光 */
  accentSoft: string
  /** 主色弱化（柔光环、描边） */
  accentDim: string
  /** 主色极弱/背景柔光 */
  accentHair: string
  /** 辅色（-1 侧 / 补色） */
  secondary: string
  /** 辅色深 */
  secondaryDeep: string
  /** 辅色弱化/背景柔光 */
  secondaryDim: string
  /** 危险/负向提示 */
  danger: string
  /** 危险弱化 */
  dangerDim: string
  /** 描边 */
  border: string
  /** 进度轨道 */
  track: string
  /** 阴影基色（rgba） */
  shadow: string
  /** 正文/数字字体栈 */
  fontFamily: string
  /** 展示/标题字体栈 */
  fontDisplay: string
  /** 基础圆角 */
  radius: string
}

/** 皮肤标识：首版仅 warm（style-2）与 whiteGold（style-4-1） */
export type SkinId = 'warm' | 'whiteGold'
