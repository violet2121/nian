const TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/**
 * ASCII 字符串转 base64。
 * 小程序没有 btoa / Buffer，图标 SVG 源码均为 ASCII，这里手写一份即可。
 */
export function asciiToBase64(input: string): string {
  let out = ''
  for (let i = 0; i < input.length; i += 3) {
    const c1 = input.charCodeAt(i)
    const c2 = input.charCodeAt(i + 1)
    const c3 = input.charCodeAt(i + 2)
    const has2 = !Number.isNaN(c2)
    const has3 = !Number.isNaN(c3)
    out += TABLE[c1 >> 2]
    out += TABLE[((c1 & 3) << 4) | (has2 ? c2 >> 4 : 0)]
    out += has2 ? TABLE[((c2 & 15) << 2) | (has3 ? c3 >> 6 : 0)] : '='
    out += has3 ? TABLE[c3 & 63] : '='
  }
  return out
}
