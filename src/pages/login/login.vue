<script setup lang="ts">
import LoginPage from '@/components/LoginPage.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <LoginPage :style="theme.varStyle" @back="back" />
</template>
