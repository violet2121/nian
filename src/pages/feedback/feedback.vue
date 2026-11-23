<script setup lang="ts">
import FeedbackPage from '@/components/FeedbackPage.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <FeedbackPage :style="theme.varStyle" @back="back" />
</template>
