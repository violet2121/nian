<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { getConsent, setConsent } from '@/logic/privacy'
import AppIcon from '@/components/ui/AppIcon.vue'

const CONTACT_EMAIL = 'contact@example.com'

const agreed = ref(getConsent() === 'agreed')
const dialogOpen = ref(getConsent() === '')
const doc = ref<'' | 'privacy' | 'agreement'>('')

function openDialog() {
  dialogOpen.value = true
}

function onDoc(kind: 'privacy' | 'agreement') {
  openDoc(kind)
}

/** 阅读协议时先收起弹框，关闭后若尚未同意再弹回来 */
function openDoc(kind: 'privacy' | 'agreement') {
  doc.value = kind
  dialogOpen.value = false
}

function closeDoc() {
  doc.value = ''
  if (!agreed.value) dialogOpen.value = true
}

function agree() {
  setConsent('agreed')
  agreed.value = true
  dialogOpen.value = false
  doc.value = ''
  uni.$emit('nian:privacy-agreed')
  uni.showToast({ title: '已同意', icon: 'none' })
}

function useLocal() {
  setConsent('local')
  dialogOpen.value = false
  uni.showToast({ title: '已切换为仅本地使用', icon: 'none' })
}

onMounted(() => {
  uni.$on('nian:privacy-ask', openDialog)
  uni.$on('nian:privacy-doc', onDoc)
})

onUnmounted(() => {
  uni.$off('nian:privacy-ask', openDialog)
  uni.$off('nian:privacy-doc', onDoc)
})
</script>

<template>
  <!-- 首次启动的隐私告知 -->
  <view v-if="dialogOpen" class="pg-mask">
    <view class="pg-card">
      <text class="pg-title">隐私与用户协议</text>
      <view class="pg-desc">
        欢迎使用「一念之间」。只有在你主动登录、修改头像或使用云端备份时，我们才会收集必要信息：微信
        openid、邮箱或手机号、你选择的头像、备份的目标与记录。我们不收集定位与通讯录，也不会出售你的数据。
      </view>
      <view class="pg-links">
        <text class="pg-link" @tap="openDoc('privacy')">《隐私政策》</text>
        <text class="pg-link" @tap="openDoc('agreement')">《用户协议》</text>
      </view>
      <view class="pg-actions">
        <view class="pg-btn ghost" @tap="useLocal">仅本地使用</view>
        <view class="pg-btn primary" @tap="agree">同意并继续</view>
      </view>
    </view>
  </view>

  <!-- 协议正文 -->
  <view v-if="doc" class="n-page doc-page">
    <view class="n-header">
      <view class="n-back" @tap="closeDoc">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">{{ doc === 'privacy' ? '隐私政策' : '用户协议' }}</text>
      <view class="head-hold" />
    </view>

    <scroll-view scroll-y class="n-body doc-body">
      <template v-if="doc === 'privacy'">
        <text class="doc-lead">
          「一念之间」是一款个人修行 / 习惯记录工具。我们重视你的个人信息，本政策说明我们收集什么、如何使用与保护。
        </text>

        <text class="doc-h">一、我们收集的信息</text>
        <text class="doc-p">1. 登录账号：小程序端使用微信登录时获取 openid；使用账号登录时获取你填写的邮箱或手机号，密码仅以加盐单向散列形式保存。</text>
        <text class="doc-p">2. 头像：仅在你主动更换头像时读取你选择的那张图片。</text>
        <text class="doc-p">3. 修行数据：你创建的目标、心魔、修为、心法与修炼记录；开启云端备份时会上传至服务器。</text>
        <text class="doc-p">4. 安全日志：为防刷与故障排查，服务端会记录访问时间与 IP。</text>
        <text class="doc-p">我们不会收集定位、通讯录、通话记录，也不会持续访问相册。</text>

        <text class="doc-h">二、信息用途</text>
        <text class="doc-p">用于完成登录与身份识别、保存你的资料、在换机或重装后恢复数据、保障服务安全，以及处理你的反馈。</text>

        <text class="doc-h">三、存储与保护</text>
        <text class="doc-p">数据存储于中国境内的 uniCloud 支付宝云；密码使用 PBKDF2 加盐散列，无法还原明文；传输过程使用 HTTPS。我们仅在实现上述目的所需期限内保留数据。</text>

        <text class="doc-h">四、共享与第三方</text>
        <text class="doc-p">我们不会出售你的个人信息。仅在以下情形使用第三方服务：微信登录（获取 openid）、uniCloud 云服务（数据存储）。法律法规另有要求的除外。</text>

        <text class="doc-h">五、你的权利</text>
        <text class="doc-p">你可以随时在「我的 · 设置」导出本机数据、修改资料；如需查询、更正或删除云端数据（含注销账号），请发送邮件至 {{ CONTACT_EMAIL }}，我们会在 15 个工作日内处理。</text>

        <text class="doc-h">六、未成年人</text>
        <text class="doc-p">未满 14 周岁的用户应在监护人同意与指导下使用本服务；如发现未经监护人同意收集了相关信息，我们会尽快删除。</text>

        <text class="doc-h">七、政策更新与联系</text>
        <text class="doc-p">本政策更新时会在此页面公示。如有疑问，请联系 {{ CONTACT_EMAIL }}。</text>
      </template>

      <template v-else>
        <text class="doc-lead">欢迎使用「一念之间」。使用本服务即表示你已阅读并同意以下条款。</text>

        <text class="doc-h">一、服务说明</text>
        <text class="doc-p">本产品是一款个人修行 / 习惯记录工具，提供目标管理、记录统计与可选的云端备份。我们保留根据运营需要调整功能的权利。</text>

        <text class="doc-h">二、账号与安全</text>
        <text class="doc-p">请妥善保管账号与密码；因你主动泄露导致的损失由你自行承担。演示模式的数据仅用于体验，不代表真实记录。</text>

        <text class="doc-h">三、使用规范</text>
        <text class="doc-p">你不得利用本服务从事违法活动或上传违法内容。目标与心法仅用于个人记录，目前不提供公开发布功能。</text>

        <text class="doc-h">四、数据与备份</text>
        <text class="doc-p">数据默认保存在本机，卸载或清除数据可能导致丢失；云端备份需你手动触发，建议定期导出备份文件。</text>

        <text class="doc-h">五、免责声明</text>
        <text class="doc-p">本服务提供的内容与建议仅用于习惯养成参考，不构成医疗、心理或法律建议；如你处于身心困扰中，请及时寻求专业帮助。</text>

        <text class="doc-h">六、变更与终止</text>
        <text class="doc-p">条款更新时会在本页面公示。若你不同意更新内容，可停止使用并申请删除数据。</text>

        <text class="doc-h">七、联系我们</text>
        <text class="doc-p">邮箱：{{ CONTACT_EMAIL }}</text>
      </template>

      <text class="doc-date">更新日期：2026 年 11 月 22 日</text>
      <view class="doc-safe" />
    </scroll-view>

    <view v-if="!agreed" class="doc-bar">
      <view class="pg-btn primary" @tap="agree">同意并继续</view>
    </view>
  </view>
</template>

<style scoped>
.pg-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 360;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 26px;
  box-sizing: border-box;
  overflow: hidden;
  background: rgba(58, 46, 32, 0.42);
}

.pg-card {
  width: 100%;
  max-width: 336px;
  padding: 22px 20px 18px;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(180deg, var(--n-surface), var(--n-bg));
  border: 1px solid var(--n-border);
  box-shadow: 0 26px 60px -28px var(--n-shadow);
}

.pg-title {
  display: block;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1.6px;
  color: var(--n-text);
}

.pg-desc {
  display: block;
  width: 100%;
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.9;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
  white-space: normal;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.pg-links {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}

.pg-link {
  font-size: 12.5px;
  color: var(--n-accentDeep);
}

.pg-actions {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.pg-btn {
  flex: 1 1 0;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 13px;
  font-size: 13px;
  letter-spacing: 1.2px;
}

.pg-btn.primary {
  background: linear-gradient(155deg, var(--n-accentSoft), var(--n-accent) 62%, var(--n-accentDeep));
  color: var(--n-textOnAccent);
  font-weight: 600;
}

.pg-btn.ghost {
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid var(--n-border);
  color: var(--n-textDim);
}

.doc-page {
  z-index: 380;
}

.doc-body {
  height: 0;
  flex: 1 1 auto;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

.doc-lead,
.doc-h,
.doc-p,
.doc-date {
  display: block;
  width: 100%;
  white-space: normal;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.doc-lead {
  font-size: 12.5px;
  line-height: 1.95;
  letter-spacing: 0.4px;
  color: var(--n-textDim);
}

.doc-h {
  margin-top: 18px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 1px;
  color: var(--n-accentDeep);
}

.doc-p {
  margin-top: 6px;
  font-size: 12.5px;
  line-height: 1.95;
  letter-spacing: 0.3px;
  color: var(--n-textDim);
}

.doc-date {
  margin-top: 22px;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}

.doc-safe {
  height: 24px;
}

.doc-bar {
  flex: 0 0 auto;
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 14px);
}
</style>
