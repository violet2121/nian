<script setup lang="ts">
import SettingsPage from '@/components/SettingsPage.vue'
import { usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  uni.navigateBack({ delta: 1, fail: () => uni.reLaunch({ url: '/pages/index/index' }) })
}
</script>

<template>
  <SettingsPage :style="theme.varStyle" @back="back" />
</template>
