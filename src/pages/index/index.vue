<script setup lang="ts">
import { ref } from 'vue'
import { onBackPress, onLoad, onShow } from '@dcloudio/uni-app'
import HomePane from '@/components/HomePane.vue'
import BoxPane from '@/components/BoxPane.vue'
import MinePane from '@/components/MinePane.vue'
import TabBar from '@/components/TabBar.vue'
import HistoryReminderDialog from '@/components/HistoryReminderDialog.vue'
import PrivacyGate from '@/components/PrivacyGate.vue'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { useAuthStore } from '@/stores/auth'
import { markExported, takeDailyRemind } from '@/logic/history-remind'
import { exportTextFile } from '@/utils/transfer'
import { runBackHandlers } from '@/utils/back-guard'
import { toast } from '@/utils/ui'

type TabKey = 'home' | 'box' | 'mine'

const tab = ref<TabKey>('home')

const cultivation = useCultivationStore()
const goals = useGoalsStore()
const history = useHistoryStore()
const settings = useSettingsStore()
const theme = useThemeStore()
const auth = useAuthStore()

onLoad(() => {
  // 首屏直接进入，无登录门
  settings.restore()
  goals.restore()
  history.restore()
  cultivation.restore()
  auth.init()
})

/* ---------------- 记录过多提醒备份 ---------------- */
const remindOpen = ref(false)

onShow(() => {
  // 每天首次进入检测一次，达到阈值才弹框
  if (takeDailyRemind(history.count)) remindOpen.value = true
})

/** 文件名取最早 / 最晚两条记录的时间 */
function historyFileName(): string {
  const items = history.records
  if (!items.length) return 'nian-历史.json'
  const compact = (s: string) => s.replace(/[-: ]/g, '')
  const newest = items[0].at
  const oldest = items[items.length - 1].at
  return `nian-历史-${compact(oldest)}-${compact(newest)}.json`
}

async function onRemindExport() {
  try {
    const mode = await exportTextFile(historyFileName(), history.exportJson())
    if (mode === 'file') {
      // 只有真正生成文件才记为已导出，复制到剪贴板不算备份
      markExported(history.count)
      toast('已导出修炼记录')
    } else {
      toast('已复制记录内容，请粘贴保存为 .json 文件')
    }
  } catch (e: any) {
    toast(e?.message || '导出失败')
  }
}

/** 子页统一用路由打开：物理返回键 / 浏览器返回都能逐级退回 */
function go(url: string) {
  uni.navigateTo({
    url,
    fail: (err: any) => {
      toast(`打开失败：${err?.errMsg || '未知错误'}`)
    }
  })
}

function openGoals() {
  go('/pages/goals/goals')
}
function openHistory() {
  go('/pages/history/history')
}
function openReport() {
  go('/pages/report/report')
}
function openWeekly() {
  go('/pages/weekly/weekly')
}
function openQuotes() {
  go('/pages/quotes/quotes')
}
function openAdvanced() {
  go('/pages/advanced/advanced')
}
function openSettings() {
  go('/pages/settings/settings')
}
function openLogin() {
  tab.value = 'mine'
  go('/pages/login/login')
}
function openProfile() {
  tab.value = 'mine'
  go('/pages/profile/profile')
}
function openAbout() {
  go('/pages/about/about')
}
function openFeedback() {
  go('/pages/feedback/feedback')
}

/**
 * 物理返回键（App 主页面）：
 * 1. 先关闭提醒弹框与组件内弹层
 * 2. 非首页 tab 时回到首页
 * 3. 已经在首页才允许退出应用
 * 子页面由各自路由负责返回；小程序不支持拦截返回键，整段会被条件编译移除。
 */
// #ifdef APP-PLUS
onBackPress(() => {
  if (remindOpen.value) {
    remindOpen.value = false
    return true
  }
  if (runBackHandlers()) return true
  if (tab.value !== 'home') {
    tab.value = 'home'
    return true
  }
  return false
})
// #endif
</script>

<template>
  <view class="shell" :style="theme.varStyle">
    <view class="pane-wrap">
      <HomePane v-show="tab === 'home'" @open-goals="openGoals" @open-advanced="openAdvanced" />
      <BoxPane
        v-show="tab === 'box'"
        @open-history="openHistory"
        @open-report="openReport"
        @open-weekly="openWeekly"
        @open-quotes="openQuotes"
      />
      <MinePane
        v-show="tab === 'mine'"
        @open-goals="openGoals"
        @open-advanced="openAdvanced"
        @open-settings="openSettings"
        @open-login="openLogin"
        @open-profile="openProfile"
        @open-about="openAbout"
        @open-feedback="openFeedback"
      />
    </view>

    <TabBar v-model="tab" />

    <HistoryReminderDialog
      v-model:visible="remindOpen"
      :count="history.count"
      @confirm="onRemindExport"
    />

    <!-- 首启隐私告知与协议正文 -->
    <PrivacyGate />
  </view>
</template>

<style scoped>
.shell {
  position: relative;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pane-wrap {
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
}
</style>
