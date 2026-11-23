<script setup lang="ts">
import SettingsPage from '@/components/SettingsPage.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <SettingsPage :style="theme.varStyle" @back="back" />
</template>
