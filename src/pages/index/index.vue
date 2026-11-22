<script setup lang="ts">
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import HomePane from '@/components/HomePane.vue'
import BoxPane from '@/components/BoxPane.vue'
import MinePane from '@/components/MinePane.vue'
import TabBar from '@/components/TabBar.vue'
import GoalManager from '@/components/GoalManager.vue'
import HistoryPane from '@/components/HistoryPane.vue'
import MonthlyReportPane from '@/components/MonthlyReportPane.vue'
import WeeklyPane from '@/components/WeeklyPane.vue'
import QuotesPane from '@/components/QuotesPane.vue'
import HistoryReminderDialog from '@/components/HistoryReminderDialog.vue'
import AdvancedSettings from '@/components/AdvancedSettings.vue'
import SettingsPage from '@/components/SettingsPage.vue'
import LoginPage from '@/components/LoginPage.vue'
import ProfilePage from '@/components/ProfilePage.vue'
import AboutPage from '@/components/AboutPage.vue'
import FeedbackPage from '@/components/FeedbackPage.vue'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'
import { useAuthStore } from '@/stores/auth'
import { markExported, takeDailyRemind } from '@/logic/history-remind'
import { exportTextFile } from '@/utils/transfer'
import { toast } from '@/utils/ui'

type TabKey = 'home' | 'box' | 'mine'
type SubPage =
  | ''
  | 'goals'
  | 'history'
  | 'report'
  | 'weekly'
  | 'quotes'
  | 'advanced'
  | 'settings'
  | 'login'
  | 'profile'
  | 'about'
  | 'feedback'

const tab = ref<TabKey>('home')
const sub = ref<SubPage>('')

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
  if (!items.length) return 'nian-history.json'
  const compact = (s: string) => s.replace(/[-: ]/g, '')
  const newest = items[0].at
  const oldest = items[items.length - 1].at
  return `nian-history-${compact(oldest)}-${compact(newest)}.json`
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

function openGoals() {
  sub.value = 'goals'
}
function openHistory() {
  sub.value = 'history'
}
function openReport() {
  sub.value = 'report'
}
function openWeekly() {
  sub.value = 'weekly'
}
function openQuotes() {
  sub.value = 'quotes'
}
function openAdvanced() {
  sub.value = 'advanced'
}
function openSettings() {
  sub.value = 'settings'
}
function openLogin() {
  tab.value = 'mine'
  sub.value = 'login'
}
function openProfile() {
  tab.value = 'mine'
  sub.value = 'profile'
}
function openAbout() {
  sub.value = 'about'
}
function openFeedback() {
  sub.value = 'feedback'
}
function closeSub() {
  sub.value = ''
}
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

    <GoalManager v-if="sub === 'goals'" @back="closeSub" />
    <HistoryPane v-if="sub === 'history'" @back="closeSub" />
    <MonthlyReportPane v-if="sub === 'report'" @back="closeSub" />
    <WeeklyPane v-if="sub === 'weekly'" @back="closeSub" />
    <QuotesPane v-if="sub === 'quotes'" @back="closeSub" />
    <AdvancedSettings v-if="sub === 'advanced'" @back="closeSub" />
    <SettingsPage v-if="sub === 'settings'" @back="closeSub" />
    <LoginPage v-if="sub === 'login'" @back="closeSub" />
    <ProfilePage v-if="sub === 'profile'" @back="closeSub" />
    <AboutPage v-if="sub === 'about'" @back="closeSub" />
    <FeedbackPage v-if="sub === 'feedback'" @back="closeSub" />

    <HistoryReminderDialog
      v-model:visible="remindOpen"
      :count="history.count"
      @confirm="onRemindExport"
    />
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
