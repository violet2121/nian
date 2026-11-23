/**
 * 头像上传前压缩：控制在 200KB 以内，避免占用云存储配额。
 * - 小程序 / App：uni.compressImage 逐级降质
 * - H5：canvas 缩放 + JPEG 质量逐级降低，返回 File 供 uniCloud.uploadFile 使用
 */
export const AVATAR_MAX_BYTES = 200 * 1024
/** 压缩后的最大边长（像素），头像够用且能显著减小体积 */
const MAX_DIMENSION = 512

// #ifndef H5
function getFileSize(filePath: string): Promise<number> {
  return new Promise<number>((resolve) => {
    uni.getFileInfo({
      filePath,
      success: (res) => resolve(Number(res.size) || 0),
      fail: () => resolve(0)
    })
  })
}

function uniCompress(src: string, quality: number): Promise<string | null> {
  return new Promise<string | null>((resolve) => {
    uni.compressImage({
      src,
      quality,
      compressedWidth: MAX_DIMENSION,
      success: (res) => resolve(res.tempFilePath || null),
      fail: () => resolve(null)
    })
  })
}
// #endif

// #ifdef H5
/* ---------------- H5 ---------------- */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('读取图片失败'))
    img.src = src
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null)
      return
    }
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  })
}

/** 把图片按最大边长缩放后画到 canvas 上，失败返回 null */
async function h5Canvas(src: string): Promise<HTMLCanvasElement | null> {
  try {
    const img = await loadImage(src)
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    // JPEG 不支持透明，先铺白底，避免 PNG 头像出现黑边
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } catch (e) {
    return null
  }
}

async function h5CompressAvatar(src: string): Promise<File | string> {
  try {
    const canvas = await h5Canvas(src)
    if (!canvas) return src

    let last: Blob | null = null
    for (const quality of [0.85, 0.7, 0.5, 0.35, 0.25]) {
      const blob = await canvasToBlob(canvas, quality)
      if (!blob) break
      last = blob
      if (blob.size <= AVATAR_MAX_BYTES) break
    }
    if (!last) return src
    return new File([last], `avatar-${Date.now()}.jpg`, { type: 'image/jpeg' })
  } catch (e) {
    return src
  }
}
// #endif

/**
 * 压缩头像：返回文件路径（小程序 / App）或 File（H5）。
 * 原图已小于 200KB 时直接返回原路径，不做二次编码。
 */
export async function compressAvatar(src: string): Promise<string | File> {
  // #ifdef H5
  return h5CompressAvatar(src)
  // #endif
  // #ifndef H5
  const original = await getFileSize(src)
  if (original && original <= AVATAR_MAX_BYTES) return src

  let path = src
  let size = original
  for (const quality of [80, 60, 45, 30, 20]) {
    const out = await uniCompress(path, quality)
    if (!out) break
    path = String(out)
    size = await getFileSize(path)
    if (size && size <= AVATAR_MAX_BYTES) break
  }
  return path
  // #endif
}

// #ifndef H5
/** 读取本地文件为 base64 data URL（小程序 / App），失败返回空串 */
function readAsDataUrl(filePath: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      const fs = (uni as any).getFileSystemManager && (uni as any).getFileSystemManager()
      if (!fs || typeof fs.readFile !== 'function') {
        resolve('')
        return
      }
      const ext = (filePath.split('.').pop() || 'jpg').toLowerCase()
      const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
      fs.readFile({
        filePath,
        encoding: 'base64',
        success: (res: any) => {
          const data = String((res && res.data) || '')
          // 压缩失效时原图可能很大，超过阈值就不落缓存，避免撑爆本地存储
          resolve(data && data.length <= AVATAR_MAX_BYTES * 1.5 ? `data:${mime};base64,${data}` : '')
        },
        fail: () => resolve('')
      })
    } catch (e) {
      resolve('')
    }
  })
}
// #endif

/**
 * 把选中的头像压缩后转成 data URL，作为本地持久缓存。
 * - H5：选图返回 blob: 临时地址，刷新即失效，必须转 data URL
 * - 小程序 / App：临时文件路径重启后失效，压缩后读成 base64
 * 拿不到时返回空串，由调用方回退到原路径。
 */
export async function toLocalAvatarUrl(src: string): Promise<string> {
  // #ifdef H5
  if (!src) return ''
  // 已经是体积达标的 data URL，无需重复编码
  if (/^data:/.test(src) && src.length * 0.75 <= AVATAR_MAX_BYTES) return src
  const canvas = await h5Canvas(src)
  if (!canvas) return ''
  let last = ''
  for (const quality of [0.85, 0.7, 0.5, 0.35, 0.25]) {
    last = canvas.toDataURL('image/jpeg', quality)
    if (last.length * 0.75 <= AVATAR_MAX_BYTES) break
  }
  return last
  // #endif
  // #ifndef H5
  if (!src) return ''
  const compressed = await compressAvatar(src)
  const path = typeof compressed === 'string' ? compressed : src
  return readAsDataUrl(path as string)
  // #endif
}
