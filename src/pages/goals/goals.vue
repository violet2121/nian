<script setup lang="ts">
import GoalManager from '@/components/GoalManager.vue'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { useThemeStore } from '@/stores/theme'

const theme = useThemeStore()
usePageBack()

function back() {
  goBackOrHome()
}
</script>

<template>
  <GoalManager :style="theme.varStyle" @back="back" />
</template>
