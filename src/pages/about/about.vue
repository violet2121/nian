<script setup lang="ts">
import AboutPage from '@/components/AboutPage.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <AboutPage :style="theme.varStyle" @back="back" />
</template>
