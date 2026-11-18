import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  css: {
    // uni-app 会在内部以「内联 postcss 插件」的方式接管 CSS 处理，
    // 一旦存在内联配置，Vite 就不再读取 postcss.config.js，
    // 导致 tailwind 一直没生效（mt-4 等类名不产出）。
    // 这里显式注册，uni 自身的 postcss 插件仍会被 Vite 合并保留。
    postcss: {
      plugins: [tailwindcss(), autoprefixer()]
    }
  }
})
