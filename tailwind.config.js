/** @type {import('tailwindcss').Config} */
module.exports = {
  // 只扫描 src 下的 vue/ts 文件，生成用到的工具类
  content: ['./src/**/*.{vue,js,ts}'],
  // 关闭 preflight，避免与 uni-app 默认样式/小程序基础样式冲突
  corePlugins: {
    preflight: false
  },
  theme: {
    extend: {
      /**
       * 语义色 → CSS 变量（自适应皮肤）
       *
       * 1. 所有颜色都指向 var(--n-*)，由 theme store 在运行时写入 :root，
       *    切换 warm / whiteGold 皮肤时同一个类名自动跟随，无需 :class 条件绑定；
       * 2. 变量是普通颜色值而非 RGB 三元组，`text-primary/50`、`bg-primary-dim/40`
       *    这类透明度修饰符不会生效；需要透明度时继续写组件样式，使用
       *    var(--n-accentDim) / var(--n-secondaryDim) 等已带 alpha 的 token；
       * 3. 渐变、阴影、多层背景等组合样式仍写在组件 scoped 样式里；
       * 4. 微信小程序（wxss）原生支持 CSS 变量，Android / iOS App 与 H5 表现一致，
       *    因此这套映射可安全用于三端。
       *
       * 常用写法：
       *   text-ink / text-ink-dim / text-ink-faint   正文三级文字
       *   bg-page / bg-surface                       页面底 / 卡片面
       *   text-primary                               主色文字（深色，保证对比度）
       *   bg-primary-dim / border-primary-dim        主色弱化底 / 描边（半透明）
       *   text-secondary / bg-secondary-dim          辅色文字 / 弱化底
       *   text-danger / bg-danger-dim                危险提示
       */
      colors: {
        // 页面与容器
        page: 'var(--n-bg)',
        surface: 'var(--n-surface)',
        line: 'var(--n-border)',
        track: 'var(--n-track)',
        // 文字
        ink: {
          DEFAULT: 'var(--n-text)',
          dim: 'var(--n-textDim)',
          faint: 'var(--n-textFaint)',
          on: 'var(--n-textOnAccent)'
        },
        // 主色（金）
        primary: {
          DEFAULT: 'var(--n-accentDeep)',
          base: 'var(--n-accent)',
          soft: 'var(--n-accentSoft)',
          dim: 'var(--n-accentDim)',
          hair: 'var(--n-accentHair)'
        },
        // 辅色（青）
        secondary: {
          DEFAULT: 'var(--n-secondaryDeep)',
          base: 'var(--n-secondary)',
          dim: 'var(--n-secondaryDim)'
        },
        // 危险 / 负向
        danger: {
          DEFAULT: 'var(--n-danger)',
          dim: 'var(--n-dangerDim)'
        },
        shadow: 'var(--n-shadow)'
      }
    }
  },
  plugins: []
}
