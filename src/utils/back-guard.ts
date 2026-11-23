/**
 * 物理返回键守卫（App 端 onBackPress 使用）。
 * 组件在弹层打开时注册关闭逻辑，返回键优先关闭最上层的弹层。
 * 微信小程序不支持拦截物理返回键，这里只对 App / H5 生效。
 */
import { onBeforeUnmount, watch } from 'vue'
import { onBackPress } from '@dcloudio/uni-app'

type BackHandler = () => boolean

const handlers: BackHandler[] = []

/** 注册一个返回处理函数，返回解除注册的函数 */
export function pushBackHandler(fn: BackHandler): () => void {
  handlers.push(fn)
  return () => {
    const i = handlers.indexOf(fn)
    if (i >= 0) handlers.splice(i, 1)
  }
}

/** 依次执行最上层注册的处理函数；有处理则返回 true（消费返回事件） */
export function runBackHandlers(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    if (handlers[i]()) return true
  }
  return false
}

/**
 * 弹层打开时自动注册返回关闭逻辑：
 * useBackGuard(() => sheetOpen.value, () => { sheetOpen.value = false })
 */
export function useBackGuard(isOpen: () => boolean, close: () => void) {
  let release: (() => void) | null = null

  const sync = (open: boolean) => {
    if (open && !release) {
      release = pushBackHandler(() => {
        close()
        return true
      })
    } else if (!open && release) {
      release()
      release = null
    }
  }

  watch(isOpen, sync, { immediate: true })
  onBeforeUnmount(() => {
    if (release) release()
  })
}

/**
 * 子页面通用返回处理：App 端先尝试关闭页面内弹层，
 * 没有弹层时走默认行为（返回上一页）。
 * 小程序不支持拦截，会自动编译为空实现。
 */
export function usePageBack() {
  // #ifdef APP-PLUS
  onBackPress(() => runBackHandlers())
  // #endif
}

/**
 * 页面返回按钮统一入口。
 * H5 刷新后没有上一页，navigateBack 会静默失败；先判栈深度，没历史就直接回首页。
 */
export function goBackOrHome(): void {
  try {
    if (getCurrentPages().length > 1) {
      uni.navigateBack({
        delta: 1,
        fail: () => uni.reLaunch({ url: '/pages/index/index' })
      })
      return
    }
  } catch (e) {
    /* 取不到页面栈时按无历史处理 */
  }
  uni.reLaunch({ url: '/pages/index/index' })
}
