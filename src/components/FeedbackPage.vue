<script setup lang="ts">
import { ref } from 'vue'
import { useFeedbackStore } from '@/stores/feedback'
import { toast } from '@/utils/ui'
import AppIcon from '@/components/ui/AppIcon.vue'

const emit = defineEmits<{ (e: 'back'): void }>()

const feedback = useFeedbackStore()
feedback.restore()

const CONTENT_MAX = 300
const CONTACT_MAX = 60

const showForm = ref(false)
const content = ref('')
const contact = ref('')
const submitting = ref(false)

function openForm() {
  showForm.value = true
}

async function onSubmit() {
  const c = content.value.trim()
  if (!c) {
    toast('请先写下你的留言')
    return
  }
  if (submitting.value) return
  submitting.value = true
  try {
    await feedback.submit(c, contact.value)
    content.value = ''
    contact.value = ''
    showForm.value = false
    toast('感谢你的反馈')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <view class="n-page">
    <view class="n-header">
      <view class="n-back" @tap="emit('back')">
        <AppIcon name="back" :size="18" tone="textDim" />
      </view>
      <text class="n-header-title">我的反馈</text>
      <view class="head-hold" />
    </view>

    <view class="n-body">
      <!-- 留言反馈入口 -->
      <view class="n-card">
        <view class="n-row" @tap="openForm">
          <view class="n-row-icon">
            <AppIcon name="pen" :size="18" tone="accentDeep" />
          </view>
          <view class="n-row-main">
            <text class="n-row-title">留言反馈</text>
            <text class="n-row-sub">写下你的建议、想法或遇到的问题</text>
          </view>
          <text class="n-arrow">›</text>
        </view>
      </view>

      <!-- 反馈表单 -->
      <view v-if="showForm" class="form n-card">
        <view class="n-field">
          <view class="n-field-head">
            <text class="n-label">留言内容</text>
            <text class="n-count">{{ content.length }}/{{ CONTENT_MAX }}</text>
          </view>
          <view class="n-textarea">
            <textarea
              v-model="content"
              :maxlength="CONTENT_MAX"
              placeholder="说说你的想法（如：希望增加 XX 功能）"
              placeholder-class="n-ph"
              :auto-height="true"
            />
          </view>
        </view>

        <view class="n-field">
          <view class="n-field-head">
            <text class="n-label">联系方式（选填）</text>
            <text class="n-count">{{ contact.length }}/{{ CONTACT_MAX }}</text>
          </view>
          <view class="n-input">
            <input
              v-model="contact"
              :maxlength="CONTACT_MAX"
              placeholder="邮箱或微信号，方便我们回复你"
              placeholder-class="n-ph"
            />
          </view>
        </view>

        <view class="n-btn submit-btn" @tap="onSubmit">
          <AppIcon name="send" :size="17" tone="textOnAccent" />
          <text class="submit-text">提交反馈</text>
        </view>
      </view>

      <!-- 我的留言 -->
      <text class="n-sec-title">我的留言</text>

      <view v-if="feedback.items.length === 0" class="n-card">
        <view class="n-empty">
          <AppIcon name="mail" :size="40" tone="textFaint" />
          <text class="n-empty-title">还没有留言</text>
          <text class="n-empty-desc">你的每一条反馈，都会让我们变得更好</text>
        </view>
      </view>

      <view v-else class="list">
        <view v-for="item in feedback.items" :key="item.id" class="item n-card">
          <view class="item-head">
            <text class="item-time">{{ item.at }}</text>
            <text class="item-state" :class="item.synced ? 'is-synced' : ''">
              {{ item.synced ? '已同步' : '待同步' }}
            </text>
          </view>
          <text class="item-content">{{ item.content }}</text>
          <text v-if="item.contact" class="item-contact">联系：{{ item.contact }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.head-hold {
  min-width: 34px;
}

.form {
  margin-top: 14px;
  padding: 18px 16px;
}
.submit-btn {
  margin-top: 18px;
  gap: 8px;
}
.submit-text {
  font-size: 14px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.item {
  padding: 15px 16px;
}
.item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 9px;
}
.item-time {
  font-size: 10.5px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  font-variant-numeric: tabular-nums;
}
.item-state {
  font-size: 10px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--n-border);
}
.item-state.is-synced {
  color: var(--n-accentDeep);
  background: var(--n-accentDim);
  border-color: var(--n-accentDim);
}
.item-content {
  display: block;
  font-size: 13px;
  line-height: 1.75;
  letter-spacing: 0.6px;
  color: var(--n-text);
  white-space: pre-wrap;
  word-break: break-all;
}
.item-contact {
  display: block;
  margin-top: 8px;
  font-size: 11px;
  letter-spacing: 0.6px;
  color: var(--n-textFaint);
}
</style>
