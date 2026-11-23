<script setup lang="ts">
import AdvancedSettings from '@/components/AdvancedSettings.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <AdvancedSettings :style="theme.varStyle" @back="back" />
</template>
