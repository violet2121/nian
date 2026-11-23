/**
 * 跨端文件导入导出（平台分支一律用条件编译，避免真机调试下的运行时误判）。
 * - H5：Blob + a[download] 导出，input[type=file] + FileReader 导入
 * - 微信小程序：FileSystemManager 写文件 + shareFileMessage 分享导出，
 *   chooseMessageFile + readFile 导入
 * - App（安卓）：Android SAF（ACTION_OPEN_DOCUMENT / ACTION_CREATE_DOCUMENT），
 *   系统文件选择器拿到 content:// Uri 后用 ContentResolver 读写
 */

export type ExportMode = 'file' | 'clipboard'

// #ifdef H5
function h5Export(fileName: string, content: string, mime: string): Promise<ExportMode> {
  return new Promise<ExportMode>((resolve, reject) => {
    try {
      const blob = new Blob([content], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      resolve('file')
    } catch (e) {
      reject(new Error('导出失败，请重试'))
    }
  })
}

function h5Import(): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.style.display = 'none'
    document.body.appendChild(input)
    input.onchange = () => {
      const file = input.files && input.files[0]
      document.body.removeChild(input)
      if (!file) {
        reject(new Error('未选择文件'))
        return
      }
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('读取文件失败'))
      reader.readAsText(file, 'utf-8')
    }
    input.click()
  })
}
// #endif

// #ifdef MP-WEIXIN
function wxCopyFallback(wx: any, content: string): Promise<ExportMode> {
  return new Promise<ExportMode>((resolve, reject) => {
    if (typeof wx.setClipboardData !== 'function') {
      reject(new Error('导出失败，请重试'))
      return
    }
    wx.setClipboardData({
      data: content,
      success: () => resolve('clipboard'),
      fail: (err: any) => reject(new Error(err?.errMsg || '导出失败'))
    })
  })
}

function wxExport(wx: any, fileName: string, content: string): Promise<ExportMode> {
  return new Promise<ExportMode>((resolve, reject) => {
    // 开发者工具 / 老版本微信不支持文件分享，直接走剪贴板
    if (typeof wx.shareFileMessage !== 'function') {
      wxCopyFallback(wx, content).then(resolve, reject)
      return
    }
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`
    try {
      // 关键：微信要求 shareFileMessage 必须在点击手势的调用栈内调用。
      // 这里用同步写文件，写完后立刻转发，避免异步回调导致转发被静默拒绝。
      wx.getFileSystemManager().writeFileSync(filePath, content, 'utf8')
    } catch (e) {
      wxCopyFallback(wx, content).then(resolve, reject)
      return
    }
    wx.shareFileMessage({
      filePath,
      fileName,
      success: () => resolve('file'),
      fail: (err: any) => {
        // 用户主动取消则如实提示；其他失败（如开发者工具不支持）降级为复制
        if (/cancel/i.test(err?.errMsg || '')) {
          reject(new Error('已取消导出'))
          return
        }
        if (/fail api/i.test(err?.errMsg || '')) {
          wxCopyFallback(wx, content).then(
            () => reject(new Error('真机调试不支持文件转发，内容已复制，可粘贴保存为 .json')),
            reject
          )
          return
        }
        wxCopyFallback(wx, content).then(resolve, reject)
      }
    })
  })
}

function wxImport(wx: any): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (typeof wx.chooseMessageFile !== 'function') {
      reject(new Error('当前微信版本不支持选择文件，请升级后再试'))
      return
    }
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      success: (res: any) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file || !file.path) {
          reject(new Error('未选择文件'))
          return
        }
        wx.getFileSystemManager().readFile({
          filePath: file.path,
          encoding: 'utf8',
          success: (r: any) => resolve(String(r.data || '').replace(/^\uFEFF/, '')),
          fail: (err: any) => reject(new Error(`读取文件失败：${err?.errMsg || ''}`))
        })
      },
      fail: (err: any) => {
        const msg = err?.errMsg || ''
        if (/cancel/i.test(msg)) {
          reject(new Error('已取消选择'))
          return
        }
        if (/fail api/i.test(msg)) {
          reject(new Error('真机调试不支持选择聊天文件，请用「预览」或体验版测试'))
          return
        }
        reject(new Error(`选择文件失败：${msg || '未知错误'}`))
      }
    })
  })
}
// #endif

// #ifdef APP-PLUS
/** 真机诊断：模块级累积，失败时挂到 Error.detail，由页面 showModal 展示 */
let diag: string[] = []
function dlog(msg: string) {
  diag.push(msg)
  console.log('[nian-transfer]', msg)
}

type AppStage = 'launch' | 'pick' | 'read' | 'write' | 'cancel'

/** 系统选择器的兜底超时：极端情况下 Activity 被回收会导致回调永不到来 */
const SAF_TIMEOUT = 120000

function appFail(stage: AppStage, message: string): Error {
  const err = new Error(message) as any
  err.stage = stage
  err.detail = diag.slice(-10).join('\n')
  return err
}

/** 仅安卓 App；iOS 没有免插件的非媒体文件选择器 */
function requireAndroid(): any {
  const plus = (globalThis as any).plus
  if (!plus || !plus.android || plus.os?.name !== 'Android') {
    throw appFail('launch', '当前平台暂不支持文件导入导出，仅安卓 App 可用')
  }
  return plus
}

/** 部分 5+ 版本对实例调 importClass 会抛，这里只作可选增强，绝不带崩流程 */
function safeImportClass(obj: any) {
  try {
    if (obj) (globalThis as any).plus.android.importClass(obj)
  } catch (e) {
    /* 忽略 */
  }
}

/** SAF 给的是 Uri 对象；字符串路径先 parse，避免 openInputStream 传字符串报错 */
function toUri(plus: any, value: any): any {
  if (value && typeof value === 'object') {
    safeImportClass(value)
    return value
  }
  const Uri = plus.android.importClass('android.net.Uri')
  return Uri.parse(String(value))
}

/** 三条取流路径依次尝试：不同 ROM 的 provider 差异极大 */
function openUriStream(plus: any, resolver: any, uri: any): any {
  const attempts: Array<[string, () => any]> = [
    ['openInputStream', () => resolver.openInputStream(uri)],
    [
      'openAssetFileDescriptor',
      () => {
        const afd = resolver.openAssetFileDescriptor(uri, 'r')
        if (!afd) return null
        safeImportClass(afd)
        return afd.createInputStream()
      }
    ],
    [
      'openFileDescriptor',
      () => {
        const pfd = resolver.openFileDescriptor(uri, 'r')
        if (!pfd) return null
        safeImportClass(pfd)
        return pfd.createInputStream()
      }
    ]
  ]
  for (const [name, open] of attempts) {
    try {
      const stream = open()
      if (stream) {
        dlog(`取流成功：${name}`)
        return stream
      }
      dlog(`${name} 返回空`)
    } catch (e: any) {
      dlog(`${name} 失败：${e?.message || e}`)
    }
  }
  return null
}

/** 从 content:// Uri 读文本：逐行读 + 行数上限，剥 BOM */
function readUriText(plus: any, main: any, uri: any): string {
  const resolver = main.getContentResolver()
  safeImportClass(resolver)
  const stream = openUriStream(plus, resolver, uri)
  if (!stream) throw appFail('read', '无法打开文件内容')
  safeImportClass(stream)

  const BufferedReader = plus.android.importClass('java.io.BufferedReader')
  const InputStreamReader = plus.android.importClass('java.io.InputStreamReader')
  const reader = new BufferedReader(new InputStreamReader(stream, 'UTF-8'))
  const lines: string[] = []
  const MAX_LINES = 200000
  try {
    let line: any
    while (lines.length < MAX_LINES && (line = reader.readLine()) !== null) {
      lines.push(String(line))
    }
  } finally {
    try {
      reader.close()
    } catch (e) {
      /* 忽略 */
    }
  }
  dlog(`读取 ${lines.length} 行`)
  if (!lines.length) throw appFail('read', '文件内容为空')
  return lines.join('\n').replace(/^\uFEFF/, '')
}

/** 写文本到 content:// Uri */
function writeUriText(plus: any, main: any, uri: any, content: string) {
  const resolver = main.getContentResolver()
  safeImportClass(resolver)
  const out = resolver.openOutputStream(uri)
  if (!out) throw appFail('write', '无法写入目标文件')
  safeImportClass(out)
  const OutputStreamWriter = plus.android.importClass('java.io.OutputStreamWriter')
  const writer = new OutputStreamWriter(out, 'UTF-8')
  try {
    writer.write(content)
    writer.flush()
  } finally {
    try {
      writer.close()
    } catch (e) {
      /* 忽略 */
    }
  }
  dlog(`写入 ${content.length} 字符`)
}

/**
 * 启动 SAF 选择器；onActivityResult 用完立即还原，避免长期占用 plus 内部回调。
 * requestCode 在部分版本以字符串传入，统一用 Number 比较。
 */
function runSaf(
  plus: any,
  action: string,
  mime: string,
  extraTitle: string | null,
  writeGrant: boolean,
  onUri: (uri: any) => void,
  reject: (e: any) => void,
  failStage: AppStage
) {
  const main = plus.android.runtimeMainActivity()
  safeImportClass(main)
  const Intent = plus.android.importClass('android.content.Intent')
  const intent = new Intent(action)
  intent.addCategory(Intent.CATEGORY_OPENABLE)
  intent.setType(mime)
  if (extraTitle !== null) intent.putExtra(Intent.EXTRA_TITLE, extraTitle)
  intent.addFlags(
    writeGrant ? Intent.FLAG_GRANT_WRITE_URI_PERMISSION : Intent.FLAG_GRANT_READ_URI_PERMISSION
  )

  const REQ = 0x5f11
  const prev = main.onActivityResult
  const restore = () => {
    main.onActivityResult = typeof prev === 'function' ? prev : null
  }
  let settled = false
  // 回调丢失（选文件时系统回收 Activity 等）时不能让 Promise 永久挂起，
  // 否则用户点完「导入」界面毫无反应。
  const timer = setTimeout(() => {
    if (settled) return
    settled = true
    restore()
    reject(appFail('launch', '没有收到系统文件选择器的结果，请重试'))
  }, SAF_TIMEOUT)

  main.onActivityResult = (requestCode: any, resultCode: any, data: any) => {
    if (Number(requestCode) !== REQ) {
      if (typeof prev === 'function') prev(requestCode, resultCode, data)
      return
    }
    clearTimeout(timer)
    restore()
    if (settled) return
    settled = true
    // RESULT_OK 恒为 -1
    if (Number(resultCode) !== -1) {
      reject(appFail('cancel', '已取消'))
      return
    }
    try {
      safeImportClass(data)
      const uri = data && data.getData()
      if (!uri) throw appFail(failStage, '未获取到文件')
      dlog(`SAF 返回 Uri：${String(uri).slice(0, 90)}`)
      onUri(uri)
    } catch (e: any) {
      reject(e?.stage ? e : appFail(failStage, '文件处理失败：' + (e?.message || e)))
    }
  }

  try {
    main.startActivityForResult(intent, REQ)
    dlog('SAF 选择器已启动：' + action)
  } catch (e: any) {
    clearTimeout(timer)
    restore()
    reject(appFail('launch', '无法打开文件选择器：' + (e?.message || e)))
  }
}

/** 系统文件选择器选文件，再按 UTF-8 读取（content:// 走 SAF） */
function appImport(): Promise<string> {
  diag = []
  return new Promise<string>((resolve, reject) => {
    let plus: any
    try {
      plus = requireAndroid()
    } catch (e) {
      reject(e)
      return
    }
    const Intent = plus.android.importClass('android.content.Intent')
    runSaf(
      plus,
      Intent.ACTION_OPEN_DOCUMENT,
      '*/*',
      null,
      false,
      (uri) => resolve(readUriText(plus, plus.android.runtimeMainActivity(), toUri(plus, uri))),
      reject,
      'pick'
    )
  })
}

/** 弹出系统文件夹选择器，让用户选保存位置与文件名 */
function appExport(fileName: string, content: string, mime: string): Promise<ExportMode> {
  diag = []
  return new Promise<ExportMode>((resolve, reject) => {
    let plus: any
    try {
      plus = requireAndroid()
    } catch (e) {
      reject(e)
      return
    }
    const Intent = plus.android.importClass('android.content.Intent')
    // Android 不认带 charset 的 mime，只取主类型
    const baseMime = String(mime || 'application/json').split(';')[0]
    runSaf(
      plus,
      Intent.ACTION_CREATE_DOCUMENT,
      baseMime,
      fileName,
      true,
      (uri) => {
        writeUriText(plus, plus.android.runtimeMainActivity(), toUri(plus, uri), content)
        resolve('file')
      },
      reject,
      'pick'
    )
  })
}
// #endif

/** 统一错误提示：App 端带诊断信息用弹窗展示，其他端保持 toast */
export function showTransferError(e: any, fallback: string) {
  const stage = e?.stage
  if (stage === 'cancel' || /取消/i.test(e?.message || '')) return
  const detail = e?.detail
  if (detail) {
    uni.showModal({ title: fallback, content: String(detail), showCancel: false })
  } else {
    uni.showToast({ title: e?.message || fallback, icon: 'none' })
  }
}

/** 导出文本文件（JSON / CSV），返回导出方式以便提示成功/失败 */
export function exportTextFile(
  fileName: string,
  content: string,
  mime = 'application/json;charset=utf-8'
): Promise<ExportMode> {
  // #ifdef MP-WEIXIN
  return wxExport((globalThis as any).wx, fileName, content)
  // #endif
  // #ifdef H5
  return h5Export(fileName, content, mime)
  // #endif
  // #ifdef APP-PLUS
  return appExport(fileName, content, mime)
  // #endif
}

/** 选择并读取一个文本文件，返回文件内容 */
export function pickTextFile(): Promise<string> {
  // #ifdef MP-WEIXIN
  return wxImport((globalThis as any).wx)
  // #endif
  // #ifdef H5
  return h5Import()
  // #endif
  // #ifdef APP-PLUS
  return appImport()
  // #endif
}
