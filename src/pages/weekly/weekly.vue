<script setup lang="ts">
import WeeklyPane from '@/components/WeeklyPane.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <WeeklyPane :style="theme.varStyle" @back="back" />
</template>
