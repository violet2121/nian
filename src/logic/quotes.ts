/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-21 21:07:31
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-21 21:56:40
 * @FilePath: /nian/code/src/logic/quotes.ts
 * @Description: 
 */
/**
 * 心法（语录）数据：内置语句、八种可选颜色、长度限制。
 * 纯数据与规则，不依赖 UI 与 store。
 */

export interface QuoteColor {
  key: string
  label: string
  /** 文字色：在宣纸底色上保证可读 */
  hex: string
}

/** 八色：一个默认墨色 + 七个清新色 */
export const QUOTE_COLORS: QuoteColor[] = [
  { key: 'cinnabar', label: '朱砂', hex: '#b4462f' },
  { key: 'orange', label: '橙色', hex: '#ff8c32' },
  { key: 'pine', label: '松绿', hex: '#4e7a5f' },
  { key: 'stone', label: '石青', hex: '#4a7289' },
  { key: 'perple', label: '紫色', hex: '#aa96da' },
  { key: 'gamboge', label: '藤黄', hex: '#a8791f' },
  // { key: 'lotus', label: '藕荷', hex: '#a2648c' },
  { key: 'tea', label: '茶褐', hex: '#7a5a3f' },
  { key: 'ink', label: '墨色', hex: '#3d3a34' },
  // { key: 'indigo', label: '黛紫', hex: '#5c5470' }
]

export const DEFAULT_COLOR = 'cinnabar'

export function colorOf(key: string): string {
  return (QUOTE_COLORS.find((c) => c.key === key) || QUOTE_COLORS[0]).hex
}

export interface Quote {
  id: string
  text: string
  color: string
}

export const QUOTE_LIMITS = {
  text: 60
}

/** 内置心法：首次启动或数据为空时写入 */
export const DEFAULT_QUOTES: Quote[] = [
  { id: 'q_default_1', text: '心魔念起时，去做最简单的修行，哪怕只是看看风景～', color: 'pine' },
  { id: 'q_default_2', text: '放下心魔的那一刻，你就已经靠近目标了。', color: 'stone' },
  { id: 'q_default_3', text: '千里之行，始于足下。', color: 'ink' },
  { id: 'q_default_4', text: '一旦你成功养成健康的新习惯，一切都会变得轻松起来。', color: 'pine' },
  { id: 'q_default_5', text: '而且如果先采取行动，动力就会被迅速地激发。', color: 'lotus' },
  { id: 'q_default_6', text: '现在就是昨天的「之后」，所以「之后」是个糟糕的计划。', color: 'cinnabar' }
]

export function createQuote(text: string, color = DEFAULT_COLOR): Quote {
  return {
    id: `q_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    text: text.slice(0, QUOTE_LIMITS.text),
    color
  }
}

/** 清洗外部数据（缓存 / 导入） */
export function sanitizeQuote(raw: unknown): Quote | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const text = typeof o.text === 'string' ? o.text.trim().slice(0, QUOTE_LIMITS.text) : ''
  if (!text) return null
  const color = typeof o.color === 'string' && QUOTE_COLORS.some((c) => c.key === o.color)
    ? o.color
    : DEFAULT_COLOR
  const id = typeof o.id === 'string' && o.id ? o.id : `q_${Date.now()}_${Math.floor(Math.random() * 10000)}`
  return { id, text, color }
}

export function cloneDefaults(): Quote[] {
  return DEFAULT_QUOTES.map((q) => ({ ...q }))
}
