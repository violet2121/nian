/*
 * @Author: violet21 contact@example.com
 * @Date: 2026-11-17 20:34:14
 * @LastEditors: violet21 contact@example.com
 * @LastEditTime: 2026-11-19 00:30:23
 * @FilePath: /nian/code/src/theme/skins.ts
 * @Description: 
 */
import type { ThemeTokens, SkinId } from './types'

/**
 * style-2 温暖疗愈版（默认皮肤）
 * 提取自原型 style-2-warm-healing.html
 */
const warm: ThemeTokens = {
  bg: '#FBF5EA',
  surface: '#FFFDF8',
  text: '#4B4133',
  textDim: '#98907F',
  textFaint: '#B0A390',
  textOnAccent: '#7C5516',
  accent: '#F5B94A',
  accentDeep: '#EDA23C',
  accentSoft: '#F9DCA6',
  accentDim: 'rgba(245,185,74,0.26)',
  accentHair: 'rgba(255,224,164,0.55)',
  secondary: '#B6DCC9',
  secondaryDeep: '#4E6D5D',
  secondaryDim: 'rgba(182,220,201,0.45)',
  danger: '#D9A29A',
  dangerDim: '#C18E86',
  border: 'rgba(255,255,255,0.85)',
  track: '#EFE6D6',
  shadow: 'rgba(150,120,80,0.55)',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  fontDisplay:
    '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  radius: '26px'
}

/**
 * style-4-1 白金修仙 · 日间
 * 提取自原型 style-4-white-gold-immortal.html
 */
const whiteGold: ThemeTokens = {
  bg: '#fcf9f2',
  surface: '#fffdf8',
  text: '#223a3a',
  textDim: '#3f5755',
  textFaint: '#6e7a72',
  textOnAccent: '#fffdf5',
  accent: '#a8823f',
  accentDeep: '#86652d',
  accentSoft: '#c3a25c',
  accentDim: 'rgba(168,130,63,0.42)',
  accentHair: 'rgba(201,168,106,0.16)',
  secondary: '#c2d2ca',
  secondaryDeep: '#37524e',
  secondaryDim: 'rgba(120,150,140,0.14)',
  danger: '#48625f',
  dangerDim: '#37524e',
  border: 'rgba(168,130,63,0.26)',
  track: 'rgba(34,58,58,0.08)',
  shadow: 'rgba(74,62,42,0.2)',
  fontFamily:
    '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "Kaiti SC", "SimSun", serif',
  fontDisplay:
    '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "Kaiti SC", "SimSun", serif',
  radius: '18px'
}

export const skins: Record<SkinId, ThemeTokens> = {
  warm,
  whiteGold
}

export const skinMeta: Record<SkinId, { label: string; swatch: string }> = {
  warm: { label: '暖疗', swatch: '#F5B94A' },
  whiteGold: { label: '白金', swatch: '#A8823F' }
}

/** 皮肤顺序（用于切换面板展示） */
export const skinOrder: SkinId[] = ['warm', 'whiteGold']
