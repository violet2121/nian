<script setup lang="ts">
import MonthlyReportPane from '@/components/MonthlyReportPane.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <MonthlyReportPane :style="theme.varStyle" @back="back" />
</template>
