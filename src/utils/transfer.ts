/**
 * 跨端文件导入导出（平台分支一律用条件编译，避免真机调试下的运行时误判）。
 * - H5：Blob + a[download] 导出，input[type=file] + FileReader 导入
 * - 微信小程序：FileSystemManager 写文件 + shareFileMessage 分享导出，
 *   chooseMessageFile + readFile 导入
 * - App 及其他平台：暂不支持
 */

export type ExportMode = 'file' | 'clipboard'

const UNSUPPORTED = '当前平台暂不支持文件导入导出，请使用 H5 或微信小程序'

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
          success: (r: any) => resolve(String(r.data || '')),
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
  return Promise.reject(new Error(UNSUPPORTED))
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
  return Promise.reject(new Error(UNSUPPORTED))
  // #endif
}
