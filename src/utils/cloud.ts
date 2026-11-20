/**
 * uniCloud 云函数调用封装（H5 / 小程序 / App 通用）。
 * 统一返回约定：云函数返回 { code: 0, data } 表示成功，{ code: 1, message } 表示失败。
 */
export function cloudCall<T = any>(name: string, data?: Record<string, unknown>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cloud = (globalThis as any).uniCloud
    if (!cloud || typeof cloud.callFunction !== 'function') {
      reject(new Error('uniCloud 不可用，请确认项目已关联云服务空间'))
      return
    }
    cloud.callFunction({
      name,
      data,
      success: (res: any) => {
        const r = res && res.result
        if (r && r.code === 0) resolve(r.data as T)
        else reject(new Error((r && r.message) || '云函数调用失败'))
      },
      fail: (err: any) => reject(new Error((err && err.errMsg) || '云函数调用失败'))
    })
  })
}

/**
 * 把 uniCloud fileID 解析成可直接展示的 URL。
 * 支付宝云返回的 fileID 可能是 cloud:// 形式，<image> 无法直接渲染，需换取临时链接。
 */
export function resolveFileUrl(fileID: string): Promise<string> {
  if (!fileID) return Promise.resolve('')
  if (/^(https?:|wxfile:|blob:|data:)/.test(fileID)) return Promise.resolve(fileID)
  return new Promise<string>((resolve) => {
    const cloud = (globalThis as any).uniCloud
    if (!cloud || typeof cloud.getTempFileURL !== 'function') {
      resolve('')
      return
    }
    cloud.getTempFileURL({
      fileList: [fileID],
      success: (res: any) => {
        const item = (res && res.fileList && res.fileList[0]) || {}
        resolve(item.tempFileURL || '')
      },
      fail: () => resolve('')
    })
  })
}

/**
 * 上传文件到 uniCloud 云存储，返回 fileID。
 * filePath 用于小程序 / App；H5 传 File（压缩后的 Blob）。
 */
export function cloudUpload(source: string | File, dir = 'avatars'): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const cloud = (globalThis as any).uniCloud
    if (!cloud || typeof cloud.uploadFile !== 'function') {
      reject(new Error('uniCloud 不可用，请确认项目已关联云服务空间'))
      return
    }
    const ext = typeof source === 'string' ? source.split('.').pop() || 'png' : 'jpg'
    const cloudPath = `${dir}/${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`
    const success = (res: any) => resolve(res.fileID)
    const fail = (err: any) => {
      const msg = (err && err.errMsg) || '上传失败'
      // H5 部分版本只认 filePath：把 File 转成 blob URL 再试一次
      if (typeof source !== 'string' && /file/i.test(msg) && typeof URL !== 'undefined') {
        try {
          const url = URL.createObjectURL(source)
          cloud.uploadFile({
            cloudPath,
            filePath: url,
            success,
            fail: (e2: any) => reject(new Error((e2 && e2.errMsg) || msg))
          })
          return
        } catch (e) {
          /* 继续走 reject */
        }
      }
      reject(new Error(msg))
    }
    if (typeof source === 'string') {
      cloud.uploadFile({ cloudPath, filePath: source, success, fail })
    } else {
      cloud.uploadFile({ cloudPath, file: source, success, fail })
    }
  })
}
