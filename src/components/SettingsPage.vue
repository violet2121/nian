<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useCultivationStore } from '@/stores/cultivation'
import { useGoalsStore } from '@/stores/goals'
import { useHistoryStore } from '@/stores/history'
import { HOME_LIMIT_DEFAULT, useQuotesStore } from '@/stores/quotes'
import { useThemeStore } from '@/stores/theme'
import { skinMeta } from '@/theme/skins'
import { confirmModal, toast } from '@/utils/ui'
import { openPrivacyDoc } from '@/logic/privacy'
import { exportTextFile, pickTextFile, showTransferError } from '@/utils/transfer'
import {
  applyBackup,
  backupFileName,
  buildBackup,
  byteLength,
  DEMO_BACKUP_LIMIT,
  limitDemoBackup,
  parseBackup,
  readBackupMeta,
  writeBackupMeta,
  type BackupData
} from '@/utils/backup'
import { fetchBackupMeta, downloadBackup, uploadBackup } from '@/api/backup'
import { fetchProfile } from '@/api/auth'
import { checkFeature } from '@/api/gate'
import { DENY_MESSAGE } from '@/config/restriction'
import { useAuthStore } from '@/stores/auth'
import ClearConfirmDialog from '@/components/ClearConfirmDialog.vue'
import AccountDialog from '@/components/AccountDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const settings = useSettingsStore()
const cultivation = useCultivationStore()
const goals = useGoalsStore()
const history = useHistoryStore()
const quotes = useQuotesStore()
const theme = useThemeStore()
const auth = useAuthStore()

const switchColor = computed(() => skinMeta[theme.skin].swatch)

function onDemoChange(e: any) {
  const on = !!e.detail.value
  settings.setDemo(on)
  if (on) {
    // 每次打开演示模式都重置演示数据，期间允许随意修改
    goals.enterDemo()
    cultivation.resetDemo()
  }
  toast(on ? '演示模式已开启，你的数据不会被修改' : '演示模式已关闭')
}

/* ---------------- 用户数据备份 ---------------- */
/** 把备份包写回本地并重新载入各 store */
function reloadFromBackup(data: BackupData) {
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
  // 旧备份没有修炼记录时保留本地现有记录；有则 applyBackup 已写入并迁移
  history.restore()
  // 心法：备份里有才覆盖，旧备份不重置用户现有语句
  if ('nian-quotes' in data) quotes.restore(true)
}

async function onExportData() {
  try {
    const mode = await exportTextFile(backupFileName(), buildBackup())
    toast(mode === 'clipboard' ? '已复制备份内容，粘贴保存为 .json 即可' : '已导出用户数据')
  } catch (e: any) {
    showTransferError(e, '导出用户数据失败')
  }
}

async function onImportData() {
  // 本地文件导入不需要联网，也不能被云函数灰度开关挡住：
  // 手机浏览器访问云函数常报 request:fail，导入本身完全可以离线完成。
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
    reloadFromBackup(data)
    toast('已导入用户数据')
  } catch (e: any) {
    showTransferError(e, '导入用户数据失败')
  }
}

/* ---------------- 云端备份 / 同步 ---------------- */

/** 上传上限：超过视为异常数据，直接拦截 */
const MAX_BACKUP_BYTES = 10 * 1024 * 1024
const CONTACT_EMAIL = 'contact@example.com'

const cloudBusy = ref(false)
/** 上次备份时间：先用本地缓存占位，登录后从服务器刷新 */
const lastBackup = ref(readBackupMeta())

/** 登录后读取新账号的备份元信息（不拉取备份内容） */
async function refreshBackupMeta() {
  if (!auth.loggedIn || !auth.token) return
  try {
    const meta = await fetchBackupMeta(auth.token)
    if (!meta || !meta.updatedAt) {
      lastBackup.value = null
      return
    }
    lastBackup.value = { at: meta.updatedAt, size: meta.size }
    writeBackupMeta({ at: meta.updatedAt, size: meta.size })
  } catch (e) {
    /* 网络或未部署 backup-meta 时保留本地缓存，不打扰用户 */
  }
}

onMounted(refreshBackupMeta)
// 页面打开期间切换账号 / 重新登录，也需要拉一次
watch(() => auth.token, refreshBackupMeta)

const lastBackupText = computed(() => {
  const m = lastBackup.value
  if (!m) return '尚未备份到云端'
  const d = new Date(m.at)
  const p = (n: number) => String(n).padStart(2, '0')
  return `上次备份：${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
})

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`
  return `${Math.max(1, Math.round(bytes / 1024))}KB`
}

async function onCloudBackup() {
  if (cloudBusy.value) return
  if (!auth.loggedIn) {
    toast('请先登录后再备份')
    return
  }
  // 灰度限制：截止日期前仅指定账号可备份（后端还会再校验一次）
  try {
    await checkFeature(auth.token, auth.account)
  } catch (e: any) {
    toast(e?.message || DENY_MESSAGE)
    return
  }
  const ok = await confirmModal({
    title: '备份到云端',
    content: auth.isDemo
      ? `演示账号最多只能上传 ${DEMO_BACKUP_LIMIT} 条目标/习惯数据与 ${DEMO_BACKUP_LIMIT} 条修炼轨迹，超出部分不会上传。确定继续吗？`
      : '会把当前目标、修为、设置与修炼轨迹上传到云端，覆盖上一次的云端备份。确定继续吗？',
    confirmText: '备份'
  })
  if (!ok) return

  let payload = buildBackup()
  // 演示账号：只上传前 N 条目标/习惯
  let demoNote = ''
  if (auth.isDemo) {
    const limited = limitDemoBackup(payload)
    payload = limited.text
    if (limited.total > limited.kept) {
      demoNote = `，仅上传前 ${limited.kept} 条（共 ${limited.total} 条）`
    }
  }
  const size = byteLength(payload)
  // 防爆：数据量异常时不传，避免把数据库写爆
  if (size > MAX_BACKUP_BYTES) {
    toast(`未知异常导致备份失败，请联系 ${CONTACT_EMAIL}`)
    return
  }

  cloudBusy.value = true
  try {
    const meta = await uploadBackup(auth.token, payload)
    writeBackupMeta({ at: meta.updatedAt, size: meta.size })
    lastBackup.value = { at: meta.updatedAt, size: meta.size }
    toast(`已备份到云端（${formatSize(meta.size)}${demoNote}）`)
  } catch (e: any) {
    toast(e?.message || `备份失败，请联系 ${CONTACT_EMAIL}`)
  } finally {
    cloudBusy.value = false
  }
}

async function onCloudRestore() {
  if (cloudBusy.value) return
  if (!auth.loggedIn) {
    toast('请先登录后再同步')
    return
  }
  // 灰度限制：同步同样视为导入，走同一开关
  try {
    await checkFeature(auth.token, auth.account)
  } catch (e: any) {
    toast(e?.message || DENY_MESSAGE)
    return
  }
  const ok = await confirmModal({
    title: '从云端同步',
    content: '同步会用云端备份覆盖本地数据（目标、修为、设置与修炼轨迹），此操作不可撤销。确定继续吗？',
    confirmText: '覆盖同步'
  })
  if (!ok) return

  cloudBusy.value = true
  try {
    const { payload } = await downloadBackup(auth.token)
    // 演示账号同步同样只取前 N 条，避免把超大演示数据灌回本地
    const text = auth.isDemo ? limitDemoBackup(payload).text : payload
    const { data, error } = parseBackup(text)
    if (error || !data) {
      toast(error || '云端备份已损坏')
      return
    }
    reloadFromBackup(data)
    toast('已用云端备份覆盖本地数据')
  } catch (e: any) {
    toast(e?.message || '同步失败，请稍后再试')
  } finally {
    cloudBusy.value = false
  }
}


/* ---------------- 账号安全（修改密码 / 绑定账号） ---------------- */
const accountOpen = ref(false)
const accountMode = ref<'bind' | 'change'>('change')

const passwordSub = computed(() => {
  if (auth.isDemo) return '演示账号不支持修改密码'
  if (auth.openid && !auth.account) return '当前微信还未绑定账号（绑定暂未开放）'
  if (auth.account) return `当前账号：${auth.account}`
  return '使用原密码验证后修改'
})

async function onEditPassword() {
  if (!auth.loggedIn) {
    toast('请先登录')
    return
  }
  if (auth.isDemo) {
    toast('演示账号不支持修改密码')
    return
  }
  // 微信登录：点击时实时检测是否已绑定账号
  if (auth.openid) {
    try {
      const p = await fetchProfile(auth.token)
      if (p.account) auth.account = p.account
      if (!p.account) {
        // 绑定入口暂时关闭（后端 bind-account 已停用），恢复时取消下面两行注释
        // accountMode.value = 'bind'
        // accountOpen.value = true
        toast('绑定功能暂未开放')
        return
      }
    } catch (e: any) {
      toast(e?.message || '网络异常，请稍后再试')
      return
    }
  }
  accountMode.value = 'change'
  accountOpen.value = true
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
  // 心法同样是用户数据：清掉自定义语句并恢复内置默认，轮播条数也回到初始值
  quotes.resetToDefaults()
  quotes.setHomeLimit(HOME_LIMIT_DEFAULT)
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

      <view v-if="auth.loggedIn" class="n-group mt-4">
        <view class="n-row" @tap="onCloudBackup">
          <view class="n-row-main">
            <text class="n-row-title">备份数据</text>
            <text class="n-row-sub">{{ lastBackupText }}</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="onCloudRestore">
          <view class="n-row-main">
            <text class="n-row-title">同步数据</text>
            <text class="n-row-sub">从云端恢复，会覆盖本地数据</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view v-if="auth.loggedIn" class="n-group mt-4">
        <view class="n-row" @tap="onEditPassword">
          <view class="n-row-main">
            <text class="n-row-title">修改密码</text>
            <text class="n-row-sub">{{ passwordSub }}</text>
          </view>
          <text class="n-arrow">›</text>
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
        <view class="n-row" @tap="openPrivacyDoc('privacy')">
          <view class="n-row-main">
            <text class="n-row-title">隐私政策</text>
            <text class="n-row-sub">我们收集哪些信息、如何保护</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
        <view class="n-row" @tap="openPrivacyDoc('agreement')">
          <view class="n-row-main">
            <text class="n-row-title">用户协议</text>
            <text class="n-row-sub">服务说明与使用规范</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view class="n-group mt-4">
        <view class="n-row" @tap="askClear">
          <view class="n-row-main">
            <text class="n-row-title is-danger">清除全部数据</text>
            <text class="n-row-sub">目标、心魔、修为、修炼记录与自定义心法将全部重置</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <view class="foot-tip">
        <text class="foot-tip-text">清除后本机数据无法恢复，云端备份不受影响</text>
      </view>
    </view>

    <!-- 输入确认 -->
    <ClearConfirmDialog
      v-model:visible="clearOpen"
      title="清除全部数据"
      desc="此操作会删除全部目标、心魔、修炼记录与自定义心法（心法恢复默认），并把修为、魔气值重置为 0，且不可恢复。"
      @confirm="doClear"
    />

    <!-- 修改密码 / 绑定账号 -->
    <AccountDialog v-model:visible="accountOpen" :mode="accountMode" />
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
