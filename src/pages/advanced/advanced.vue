<script setup lang="ts">
import AdvancedSettings from '@/components/AdvancedSettings.vue'
import { usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  uni.navigateBack({ delta: 1, fail: () => uni.reLaunch({ url: '/pages/index/index' }) })
}
</script>

<template>
  <AdvancedSettings :style="theme.varStyle" @back="back" />
</template>
