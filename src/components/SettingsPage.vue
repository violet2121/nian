<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { useThemeStore } from '@/stores/theme'
import { skinMeta } from '@/theme/skins'
import { confirmModal, toast } from '@/utils/ui'
import { exportTextFile, pickTextFile } from '@/utils/transfer'
import { applyBackup, backupFileName, buildBackup, parseBackup } from '@/utils/backup'
import ClearConfirmDialog from '@/components/ClearConfirmDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const settings = useSettingsStore()
const cultivation = useCultivationStore()
const goals = useGoalsStore()
const history = useHistoryStore()
const theme = useThemeStore()

const switchColor = computed(() => skinMeta[theme.skin].swatch)

function onDemoChange(e: any) {
  const on = !!e.detail.value
  settings.setDemo(on)
  toast(on ? '演示模式已开启，你的数据不会被修改' : '演示模式已关闭')
}

/* ---------------- 用户数据备份 ---------------- */
async function onExportData() {
  try {
    await exportTextFile(backupFileName(), buildBackup())
    toast('已导出用户数据')
  } catch (e: any) {
    toast(e?.message || '导出失败')
  }
}

async function onImportData() {
  const ok = await confirmModal({
    title: '导入用户数据',
    content: '导入后会覆盖当前全部数据（目标、修为、设置与修炼轨迹），确定继续吗？',
    confirmText: '导入'
  })
  if (!ok) return
  try {
    const text = await pickTextFile()
    const { data, error } = parseBackup(text)
    if (error || !data) {
      toast(error || '导入失败')
      return
    }
    applyBackup(data)
    // 备份中缺失的模块回落到默认值，再统一重新载入
    if (!('nian-theme' in data)) theme.setSkin('warm')
    theme.init()
    if (!('nian-settings' in data)) settings.reset()
    settings.restore()
    if (!('nian-cultivation' in data)) cultivation.clear()
    cultivation.restore()
    if (!('nian-goals' in data)) goals.clear()
    goals.restore()
    if (!('nian-history' in data)) history.clear()
    history.restore()
    toast('已导入用户数据')
  } catch (e: any) {
    toast(e?.message || '导入失败')
  }
}

/* ---------------- 清除全部数据 ---------------- */
const clearOpen = ref(false)

function askClear() {
  clearOpen.value = true
}

function doClear() {
  cultivation.clear()
  goals.clear()
  history.clear()
  settings.reset()
  toast('已清除全部数据')
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">设置</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <view class="n-group">
        <view class="n-row">
          <view class="n-row-main">
            <text class="n-row-title">演示模式</text>
            <text class="n-row-sub">首页展示演示数据，你的真实数据不受影响</text>
          </view>
          <switch
            class="demo-switch"
            :checked="settings.demo"
            :color="switchColor"
            @change="onDemoChange"
          />
        </view>
      </view>

      <view class="n-group mt-4">
        <view class="n-row" @tap="onExportData">
          <view class="n-row-main">
            <text class="n-row-title">导出用户数据</text>
            <text class="n-row-sub">备份目标、修为、设置与修炼轨迹</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="onImportData">
          <view class="n-row-main">
            <text class="n-row-title">导入用户数据</text>
            <text class="n-row-sub">从备份文件恢复，覆盖当前全部数据</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view class="n-group mt-4">
        <view class="n-row" @tap="askClear">
          <view class="n-row-main">
            <text class="n-row-title is-danger">清除全部数据</text>
            <text class="n-row-sub">目标、心魔、修为与魔气值将全部重置</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view class="foot-tip">
        <text class="foot-tip-text">数据仅保存在本机，清除后无法恢复</text>
      </view>
    </view>

    <!-- 输入确认 -->
    <ClearConfirmDialog
      v-model:visible="clearOpen"
      title="清除全部数据"
      desc="此操作会删除全部目标、心魔与修炼记录，并把修为、魔气值重置为 0，且不可恢复。"
      @confirm="doClear"
    />
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.demo-switch {
  flex: 0 0 auto;
  transform: scale(0.82);
  transform-origin: right center;
}

.n-row-title.is-danger {
  color: var(--n-dangerDim);
}

.foot-tip {
  margin: 22px 0 10px;
  text-align: center;
}
.foot-tip-text {
  font-size: 10.5px;
  letter-spacing: 0.8px;
  color: var(--n-textFaint);
  opacity: 0.85;
}
</style>
