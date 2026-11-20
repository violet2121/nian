/**
 * 跨端文件导入导出
 * - H5：Blob + a[download] 导出，input[type=file] + FileReader 导入
 * - 微信小程序：FileSystemManager 写文件 + shareFileMessage 分享导出，
 *   chooseMessageFile + readFile 导入
 * - App 及其他平台：暂不支持（文件系统权限与兼容性风险较大，先不做）
 */

const UNSUPPORTED = '当前平台暂不支持文件导入导出，请使用 H5 或微信小程序'

function wxApi(): any | null {
  const wx = (globalThis as any).wx
  return wx && typeof wx.getFileSystemManager === 'function' ? wx : null
}

function isApp(): boolean {
  return !!(globalThis as any).plus
}

function isH5(): boolean {
  return !isApp() && typeof document !== 'undefined' && typeof Blob !== 'undefined'
}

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

/** 导出结果：file 表示已生成文件，clipboard 表示降级为复制到剪贴板 */
export type ExportMode = 'file' | 'clipboard'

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
    wx.getFileSystemManager().writeFile({
      filePath,
      data: content,
      encoding: 'utf8',
      success: () => {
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
            wxCopyFallback(wx, content).then(resolve, reject)
          }
        })
      },
      fail: (err: any) => reject(new Error(err?.errMsg || '写入文件失败'))
    })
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

function wxImport(wx: any): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (typeof wx.chooseMessageFile !== 'function') {
      reject(new Error('当前微信版本不支持选择文件，请升级后再试'))
      return
    }
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['json'],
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
          fail: () => reject(new Error('读取文件失败'))
        })
      },
      fail: (err: any) => reject(new Error(/cancel/i.test(err?.errMsg || '') ? '已取消选择' : '选择文件失败'))
    })
  })
}

/** 导出文本文件（JSON / CSV），返回导出方式以便提示成功/失败 */
export function exportTextFile(
  fileName: string,
  content: string,
  mime = 'application/json;charset=utf-8'
): Promise<ExportMode> {
  const wx = wxApi()
  if (wx) return wxExport(wx, fileName, content)
  if (isH5()) return h5Export(fileName, content, mime)
  return Promise.reject(new Error(UNSUPPORTED))
}

/** 选择并读取一个文本文件，返回文件内容 */
export function pickTextFile(): Promise<string> {
  const wx = wxApi()
  if (wx) return wxImport(wx)
  if (isH5()) return h5Import()
  return Promise.reject(new Error(UNSUPPORTED))
}
