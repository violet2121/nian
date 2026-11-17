/** @type {import('tailwindcss').Config} */
module.exports = {
  // 只扫描 src 下的 vue/ts 文件，生成用到的工具类
  content: ['./src/**/*.{vue,js,ts}'],
  // 关闭 preflight，避免与 uni-app 默认样式/小程序基础样式冲突
  corePlugins: {
    preflight: false
  },
  theme: {
    extend: {}
  },
  plugins: []
}
