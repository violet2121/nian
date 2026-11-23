<script setup lang="ts">
import HistoryPane from '@/components/HistoryPane.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <HistoryPane :style="theme.varStyle" @back="back" />
</template>
