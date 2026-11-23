<script setup lang="ts">
import { computed } from 'vue'
import { CONTACT_EMAIL } from '@/config'
import AppIcon from '@/components/ui/AppIcon.vue'

const props = defineProps<{
  kind: 'privacy' | 'agreement'
  agreed: boolean
}>()

const emit = defineEmits<{ (e: 'back'): void; (e: 'agree'): void }>()

/** 未配置联系邮箱时的兜底说法：引导到应用内留言反馈 */
const CONTACT_FALLBACK = '通过「我的 · 留言反馈」联系我们'
const contactBy = computed(() => (CONTACT_EMAIL ? `联系 ${CONTACT_EMAIL}` : CONTACT_FALLBACK))
const contactAction = computed(() => (CONTACT_EMAIL ? `请发送邮件至 ${CONTACT_EMAIL}` : CONTACT_FALLBACK))
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">{{ props.kind === 'privacy' ? '隐私政策' : '用户协议' }}</text>
      <view class="head-hold" />
    </view>

    <!-- 与其它子页一致用普通 view：H5 走文档滚动，App/小程序靠 .n-body 自身滚动 -->
    <view class="n-body doc-body">
      <template v-if="props.kind === 'privacy'">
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
        <text class="doc-p">你可以随时在「我的 · 设置」导出本机数据、修改资料；如需查询、更正或删除云端数据（含注销账号），{{ contactAction }}，我们会在 15 个工作日内处理。</text>

        <text class="doc-h">六、未成年人</text>
        <text class="doc-p">未满 14 周岁的用户应在监护人同意与指导下使用本服务；如发现未经监护人同意收集了相关信息，我们会尽快删除。</text>

        <text class="doc-h">七、政策更新与联系</text>
        <text class="doc-p">本政策更新时会在此页面公示。如有疑问，请{{ contactBy }}。</text>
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
        <text v-if="CONTACT_EMAIL" class="doc-p">邮箱：{{ CONTACT_EMAIL }}</text>
        <text v-else class="doc-p">{{ CONTACT_FALLBACK }}。</text>
      </template>

      <text class="doc-date">更新日期：2026 年 11 月 22 日</text>
      <view class="doc-safe" />
    </view>

    <view v-if="!props.agreed" class="doc-bar">
      <view class="pg-btn primary" @tap="emit('agree')">同意并继续</view>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.doc-body {
  height: 0;
  flex: 1 1 auto;
  width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

/* #ifdef H5 */
/* H5 走文档滚动：正文不定高、不裁切；同意按钮吸在视口底部 */
.doc-body {
  height: auto;
  flex: 0 0 auto;
}
.doc-bar {
  position: sticky;
  bottom: 0;
  background: var(--n-bg);
}
/* #endif */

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

.pg-btn {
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
</style>
