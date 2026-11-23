<script setup lang="ts">
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import LegalPage from '@/components/LegalPage.vue'
import { useThemeStore } from '@/stores/theme'
import { getConsent, setConsent } from '@/logic/privacy'
import { goBackOrHome, usePageBack } from '@/utils/back-guard'
import { toast } from '@/utils/ui'

const theme = useThemeStore()
const kind = ref<'privacy' | 'agreement'>('privacy')
const agreed = ref(getConsent() === 'agreed')

usePageBack()

onLoad((options: any) => {
  if (options?.kind === 'agreement') kind.value = 'agreement'
})

function back() {
  goBackOrHome()
}

function agree() {
  setConsent('agreed')
  agreed.value = true
  uni.$emit('nian:privacy-agreed')
  toast('已同意')
  goBackOrHome()
}
</script>

<template>
  <LegalPage :style="theme.varStyle" :kind="kind" :agreed="agreed" @back="back" @agree="agree" />
</template>
