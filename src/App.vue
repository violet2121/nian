<script setup lang="ts">
import { onHide, onLaunch } from '@dcloudio/uni-app'
import { useThemeStore } from '@/stores/theme'
import { useHistoryStore } from '@/stores/history'
import { useQuotesStore } from '@/stores/quotes'
import { useSettingsStore } from '@/stores/settings'
import { useGoalsStore } from '@/stores/goals'
import { useCultivationStore } from '@/stores/cultivation'
import { useAuthStore } from '@/stores/auth'
import { initUpdate } from '@/logic/update'
import { initDesktopFrame } from '@/utils/desktop-frame'

const theme = useThemeStore()

/**
 * 启动阶段各模块独立容错：任一模块初始化抛错（如平台差异）不能连累后面的数据恢复，
 * 否则会出现「某端冷启动后数据全丢」的假象。
 */
function safe(label: string, fn: () => void) {
  try {
    fn()
  } catch (e: any) {
    console.error(`[nian-launch] ${label} 失败：`, e?.message || e)
  }
}

onLaunch(() => {
  // 首屏直接进入，无登录门；启动即恢复并应用皮肤
  safe('theme', () => theme.init())
  // H5 桌面端模拟手机视口：375px 居中，外部填主题色
  safe('desktopFrame', () => initDesktopFrame())
  // 所有数据统一在应用启动时恢复：H5 刷新任意子页、App 冷启动都不会丢数据
  safe('settings', () => useSettingsStore().restore())
  safe('goals', () => useGoalsStore().restore())
  safe('history', () => useHistoryStore().restore())
  safe('cultivation', () => useCultivationStore().restore())
  safe('auth', () => useAuthStore().init())
  // 心法用于首页轮播，启动时先恢复，避免闪一下默认句
  safe('quotes', () => useQuotesStore().restore())
  // 监听小程序新版本就绪（H5 无此能力，内部已判空）
  safe('update', () => initUpdate())
})

onHide(() => {
  // 修炼记录是防抖落盘，切后台/关页时立刻写一次，避免丢最后几条
  useHistoryStore().persistNow()
})
</script>

<style>
/* 全局基础样式：跨端均以 page 为根 */
page {
  background-color: #fbf5ea;
}

/* #ifndef H5 */
page {
  height: 100%;
}
/* #endif */

view,
text {
  box-sizing: border-box;
}

page,
body {
  margin: 0;
  padding: 0;
}

/* #ifdef H5 */
/**
 * 手机端交给「文档原生滚动」：
 * 不依赖任何内层 overflow 容器，也不需要 html→.n-page 的高度链。
 * 小米 / 夸克 / vivo 自带浏览器等安卓内核里，内层 overflow-y 滚动经常整体失效
 * （桌面 Chromium 无此问题，所以电脑上一直正常），原生滚动则是所有浏览器都可靠的路径。
 */
html.n-h5 {
  height: auto;
  min-height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  /* 避免下拉刷新打断页内滚动 */
  overscroll-behavior-y: none;
}

/**
 * body 必须保持 overflow: visible。
 * 一旦 body 成为滚动容器，页面里 position: sticky 的元素（吸顶头）会相对 body 而不是文档，
 * 而 body 本身不滚动 → 吸顶立刻失效。
 */
html.n-h5 body {
  height: auto;
  min-height: 100%;
  overflow: visible;
}

html.n-h5 uni-app,
html.n-h5 uni-page,
html.n-h5 uni-page-wrapper,
html.n-h5 uni-page-body {
  height: auto;
  min-height: 100%;
  overflow: visible;
}

/* 桌面端模拟手机：375px 居中视口，外部填充当前主题色；桌面仍用容器内滚动 */
html.n-desktop-frame,
html.n-desktop-frame body {
  height: 100%;
  overflow: hidden;
  background-color: var(--n-bg, #fbf5ea);
}

html.n-desktop-frame uni-app {
  display: block;
  position: relative;
  width: 375px;
  max-width: 100vw;
  height: 100vh;
  margin: 0 auto;
  overflow: hidden;
  /* 创建包含块：让页面内 position:fixed 的浮层限制在 375px 视口内 */
  transform: translateZ(0);
  background: var(--n-bg, #fbf5ea);
  box-shadow: 0 0 0 1px var(--n-border, rgba(0, 0, 0, 0.08)), 0 24px 80px -30px rgba(58, 46, 32, 0.35);
}

/* 桌面容器内仍是「容器内滚动」：恢复高度链与内层滚动 */
html.n-desktop-frame uni-app,
html.n-desktop-frame uni-page,
html.n-desktop-frame uni-page-wrapper,
html.n-desktop-frame uni-page-body {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
/* #endif */
</style>
