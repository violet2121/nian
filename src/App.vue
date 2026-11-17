<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()

onLaunch(() => {
  // 首屏直接进入，无登录门；启动即恢复并应用皮肤
  theme.init()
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
