<script setup lang="ts">
import { onHide, onLaunch } from '@dcloudio/uni-app'
import { useThemeStore } from '@/stores/theme'
import { useHistoryStore } from '@/stores/history'
import { useQuotesStore } from '@/stores/quotes'
import { initUpdate } from '@/logic/update'

const theme = useThemeStore()

onLaunch(() => {
  // 首屏直接进入，无登录门；启动即恢复并应用皮肤
  theme.init()
  // 心法用于首页轮播，启动时先恢复，避免闪一下默认句
  useQuotesStore().restore()
  // 监听小程序新版本就绪（H5 无此能力，内部已判空）
  initUpdate()
})

onHide(() => {
  // 修炼记录是防抖落盘，切后台/关页时立刻写一次，避免丢最后几条
  useHistoryStore().persistNow()
})
</script>

<style>
/* 全局基础样式：跨端均以 page 为根 */
page {
  height: 100%;
  background-color: #fbf5ea;
}

view,
text {
  box-sizing: border-box;
}

page,
body {
  margin: 0;
  padding: 0;
}
</style>
