<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import HomePane from '@/components/HomePane.vue'
import BoxPane from '@/components/BoxPane.vue'
import MinePane from '@/components/MinePane.vue'
import TabBar from '@/components/TabBar.vue'
import GoalManager from '@/components/GoalManager.vue'
import HistoryPane from '@/components/HistoryPane.vue'
import AdvancedSettings from '@/components/AdvancedSettings.vue'
import SettingsPage from '@/components/SettingsPage.vue'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { useSettingsStore } from '@/stores/settings'
import { useThemeStore } from '@/stores/theme'

type TabKey = 'home' | 'box' | 'mine'
type SubPage = '' | 'goals' | 'history' | 'advanced' | 'settings'

const tab = ref<TabKey>('home')
const sub = ref<SubPage>('')

const cultivation = useCultivationStore()
const goals = useGoalsStore()
const history = useHistoryStore()
const settings = useSettingsStore()
const theme = useThemeStore()

onLoad(() => {
  // 首屏直接进入，无登录门
  settings.restore()
  goals.restore()
  history.restore()
  cultivation.restore()
})

function openGoals() {
  sub.value = 'goals'
}
function openHistory() {
  sub.value = 'history'
}
function openAdvanced() {
  sub.value = 'advanced'
}
function openSettings() {
  sub.value = 'settings'
}
function closeSub() {
  sub.value = ''
}
</script>

<template>
  <view class="shell" :style="theme.varStyle">
    <view class="pane-wrap">
      <HomePane v-show="tab === 'home'" @open-goals="openGoals" />
      <BoxPane v-show="tab === 'box'" @open-history="openHistory" />
      <MinePane
        v-show="tab === 'mine'"
        @open-goals="openGoals"
        @open-advanced="openAdvanced"
        @open-settings="openSettings"
      />
    </view>

    <TabBar v-model="tab" />

    <GoalManager v-if="sub === 'goals'" @back="closeSub" />
    <HistoryPane v-if="sub === 'history'" @back="closeSub" />
    <AdvancedSettings v-if="sub === 'advanced'" @back="closeSub" />
    <SettingsPage v-if="sub === 'settings'" @back="closeSub" />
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
