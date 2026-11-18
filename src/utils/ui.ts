import { useThemeStore } from '@/stores/theme'

export function toast(title: string) {
  uni.showToast({ title, icon: 'none', duration: 1800 })
}

export interface ConfirmOptions {
  title: string
  content: string
  confirmText?: string
  cancelText?: string
}

/** 二次确认弹窗：确认按钮跟随主题色，取消按钮为灰色 */
export function confirmModal(opts: ConfirmOptions): Promise<boolean> {
  const tokens = useThemeStore().tokens
  return new Promise<boolean>((resolve) => {
    uni.showModal({
      title: opts.title,
      content: opts.content,
      confirmText: opts.confirmText || '确定',
      cancelText: opts.cancelText || '取消',
      confirmColor: tokens.accentDeep,
      cancelColor: tokens.textDim,
      success: (res) => resolve(!!res.confirm),
      fail: () => resolve(false)
    })
  })
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function stamp(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** 当前本地时间，格式 2026-11-16 22:30:30 */
export function nowText(): string {
  return stamp(new Date())
}

/** 兼容旧的毫秒时间戳，统一转为本地时间文本 */
export function toTimeText(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return stamp(new Date(value))
  return nowText()
}
