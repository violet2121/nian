<script setup lang="ts">
import { ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useCultivationStore } from '@/stores/cultivation'
import { validateStages, type RealmStage } from '@/logic/realms'
import { confirmModal, toast } from '@/utils/ui'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const settings = useSettingsStore()
const cultivation = useCultivationStore()

interface DraftRow {
  name: string
  threshold: string
}

function toDraft(list: RealmStage[]): DraftRow[] {
  return list.map((x) => ({ name: x.name, threshold: String(x.threshold) }))
}

const draftRealms = ref<DraftRow[]>(toDraft(settings.realms))
const draftDemons = ref<DraftRow[]>(toDraft(settings.demons))

/** 列表上方的分段：目标（修为门槛）/ 心魔（魔气阈值） */
const tab = ref<'goal' | 'demon'>('goal')

function toStages(rows: DraftRow[]): RealmStage[] {
  return rows.map((r) => ({ name: r.name, threshold: Number(r.threshold) }))
}

/** 保存前校验 + 二次提醒 */
async function onSave() {
  const realms = toStages(draftRealms.value)
  const demons = toStages(draftDemons.value)

  const err = validateStages(realms, true) || validateStages(demons, false)
  if (err) {
    toast(err)
    return
  }

  const ok = await confirmModal({
    title: '确认修改',
    content: '境界门槛与魔修阈值修改后将立即影响首页称号与进度展示，且不会自动还原。确认保存吗？',
    confirmText: '确认保存',
    cancelText: '再想想'
  })
  if (!ok) return

  settings.save(realms, demons)
  toast('已保存')
  emit('back')
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">进阶设置</text>
      <text class="save-link" @tap="onSave">保存</text>
    </view>

    <view class="n-body">
      <!-- 当前状态 -->
      <view class="now n-card">
        <view class="now-item">
          <text class="now-label">当前修为</text>
          <text class="now-value">{{ cultivation.viewTotal }}</text>
        </view>
        <view class="now-line" />
        <view class="now-item">
          <text class="now-label">当前称号</text>
          <text class="now-value is-small">{{ cultivation.realmName }}</text>
        </view>
        <view class="now-line" />
        <view class="now-item">
          <text class="now-label">魔气值</text>
          <text class="now-value is-danger">{{ cultivation.viewMagic }}</text>
        </view>
      </view>

      <view v-if="cultivation.demonName" class="warn">
        <text class="warn-text">已入「{{ cultivation.demonName }}」，请及时回头</text>
      </view>

      <!-- 分段：目标 / 心魔 -->
      <view class="thr-tabs">
        <view class="thr-tab" :class="{ on: tab === 'goal' }" @tap="tab = 'goal'">目标</view>
        <view class="thr-tab" :class="{ on: tab === 'demon', 'is-demon': true }" @tap="tab = 'demon'">心魔</view>
      </view>

      <template v-if="tab === 'goal'">
        <view class="n-group">
          <view v-for="(row, i) in draftRealms" :key="row.name" class="n-row thr-row">
            <text class="thr-name is-danger">{{ row.name }}</text>
            <view class="thr-input">
              <input v-model="draftRealms[i].threshold" type="number" class="thr-field" />
            </view>
          </view>
        </view>
        <text class="hint">门槛为「累计修为」，需从 0 开始严格递增</text>
      </template>

      <template v-else>
        <view class="n-group">
          <view v-for="(row, i) in draftDemons" :key="row.name" class="n-row thr-row is-demon">
            <text class="thr-name">{{ row.name }}</text>
            <view class="thr-input is-demon">
              <input v-model="draftDemons[i].threshold" type="number" class="thr-field" />
            </view>
          </view>
        </view>
        <text class="hint">魔气值 = 点「−1」的次数累计，只增不减</text>
      </template>

      <view class="foot-tip">
        <text class="foot-tip-text">修改不会立刻生效，需点击「保存」并在弹窗中二次确认</text>
      </view>
    </view>
  </view>
</template>

<style scoped>
.save-link {
  min-width: 74px;
  text-align: right;
  font-size: 13px;
  letter-spacing: 1.2px;
  color: var(--n-accentDeep);
  font-weight: 600;
}

.now {
  display: flex;
  align-items: center;
  padding: 16px 8px;
}
.now-item {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.now-label {
  font-size: 10px;
  letter-spacing: 1px;
  color: var(--n-textFaint);
}
.now-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--n-accentDeep);
  font-variant-numeric: tabular-nums;
}
.now-value.is-small {
  font-size: 14px;
  letter-spacing: 1px;
}
.now-value.is-danger {
  color: var(--n-dangerDim);
}
.now-line {
  width: 1px;
  height: 26px;
  background: var(--n-border);
}

.warn {
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 14px;
  background: rgba(217, 162, 154, 0.14);
  border: 1px solid var(--n-danger);
}
.warn-text {
  font-size: 11.5px;
  letter-spacing: 0.8px;
  color: var(--n-dangerDim);
}

/* 目标 / 心魔 分段 */
.thr-tabs {
  display: inline-flex;
  gap: 2px;
  margin: 22px 0 14px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--n-border);
}
.thr-tab {
  min-width: 62px;
  height: 30px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  font-size: 13px;
  letter-spacing: 2px;
  color: var(--n-textDim);
  transition: all 0.2s ease;
}
.thr-tab.on {
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-weight: 600;
  box-shadow: 0 8px 16px -12px var(--n-shadow);
}
/* 心魔侧沿用系统绿（与首页「−1」同色系） */
.thr-tab.on.is-demon {
  background: linear-gradient(155deg, var(--n-secondary), var(--n-secondaryDeep));
  color: #f6fbf8;
  box-shadow: 0 8px 16px -12px rgba(78, 109, 93, 0.7);
}

.thr-row {
  padding: 11px 16px;
}
.thr-name {
  flex: 1 1 auto;
  font-size: 13.5px;
  letter-spacing: 1.2px;
  color: var(--n-text);
}
.thr-name.is-danger {
  color: var(--n-dangerDim);
}
.thr-input {
  flex: 0 0 92px;
  height: 38px;
  display: flex;
  align-items: center;
  padding: 0 12px;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid var(--n-border);
}
.thr-field {
  width: 100%;
  text-align: right;
  font-size: 14px;
  font-weight: 600;
  color: var(--n-accentDeep);
  font-variant-numeric: tabular-nums;
}
.thr-field .uni-input-input {
  color: var(--n-accentDeep);
}
/* 心魔阈值数字：系统绿 */
.thr-input.is-demon .thr-field,
.thr-input.is-demon .thr-field .uni-input-input {
  color: var(--n-secondaryDeep);
  caret-color: var(--n-secondaryDeep);
}

.hint {
  display: block;
  margin: 9px 4px 0;
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  opacity: 0.85;
}

.foot-tip {
  margin: 26px 0 10px;
  padding: 12px 14px;
  border-radius: 14px;
  border: 1px dashed var(--n-border);
  background: rgba(255, 255, 255, 0.35);
}
.foot-tip-text {
  font-size: 10.5px;
  line-height: 1.7;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}
</style>
