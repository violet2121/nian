<script setup lang="ts">
import { computed } from 'vue'
import { icons } from './icons'
import { asciiToBase64 } from '@/utils/base64'
import { useThemeStore } from '@/stores/theme'
import type { ThemeTokens } from '@/theme/types'

/**
 * 跨端图标。
 * - H5 / App：直接内联渲染 SVG；
 * - 微信小程序：WXML 不认识 <svg>，改为 data URI 的 <image> 承载同一份矢量源。
 *
 * 颜色通过 tone（主题 token 名）或 color（直接给色值）替换 currentColor，
 * 这样换肤后图标颜色会跟着变。
 */
const props = withDefaults(
  defineProps<{
    name: string
    /** 正方形尺寸（px）；宽高不同时用 w / h 覆盖 */
    size?: number
    w?: number
    h?: number
    /** 主题 token 名，如 accentDeep / text / textOnAccent */
    tone?: keyof ThemeTokens
    /** 直接指定色值，优先级高于 tone */
    color?: string
  }>(),
  {
    size: 20,
    w: 0,
    h: 0,
    tone: 'text',
    color: ''
  }
)

const theme = useThemeStore()

const resolved = computed(() => {
  if (props.color) return props.color
  const v = theme.tokens[props.tone]
  return typeof v === 'string' ? v : 'currentColor'
})

const markup = computed(() => {
  const raw = icons[props.name] || ''
  return raw.replace(/currentColor/g, resolved.value)
})

const src = computed(() => `data:image/svg+xml;base64,${asciiToBase64(markup.value)}`)
const box = computed(() => {
  const width = props.w || props.size
  const height = props.h || props.size
  return { width: `${width}px`, height: `${height}px` }
})
</script>

<template>
  <!-- #ifdef MP-WEIXIN -->
  <image class="n-icon" :src="src" mode="aspectFit" :style="box" />
  <!-- #endif -->
  <!-- #ifndef MP-WEIXIN -->
  <view class="n-icon" :style="box" v-html="markup" />
  <!-- #endif -->
</template>

<style scoped>
.n-icon {
  display: inline-block;
  flex: 0 0 auto;
  vertical-align: middle;
}
.n-icon :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
