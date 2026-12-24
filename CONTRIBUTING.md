# 参与贡献

感谢你有兴趣改进「一念之间」。这是一个个人项目，但 issue 和 PR 都欢迎。

## 开发环境

Node ≥ 22.12（Vite 插件的最低版本要求），包管理用 npm，依赖已锁定。

```bash
npm ci            # 用 ci 而不是 install，保持 lock 文件一致
npm run dev       # H5
npm run dev:mp-weixin
npm run dev:app   # 建议再配合 HBuilderX 运行到真机
```

首次运行前复制配置模板：

```bash
cp .env.example .env.local
```

`.env.local` 里只放联系邮箱、白名单、H5 网站应用 AppID 这类**公开值**。AppSecret 一律只放云函数环境变量，不进前端、不进仓库。留空的项不会让构建失败，相关界面会自动隐藏。

## 提交前自检

```bash
npm run type-check                # 必跑
npm run build                     # H5
npm run build:mp-weixin           # 小程序
```

三端构建至少要跑通你改动涉及的那一端。涉及视觉的改动，请附一张截图或一段录屏。

## 代码约定

- 平台分支**只用条件编译**（`#ifdef H5` / `#ifdef APP-PLUS` / `#ifdef MP-WEIXIN`），不做运行时 UA 或 `uni.getSystemInfoSync` 判断。
- 颜色一律取主题 CSS 变量（`--n-accent` / `--n-text` / `--n-secondary` …），不硬编码色值，否则换肤会失效。
  新增独立页面记得绑定 `theme.varStyle`，否则页面内拿不到变量。
- 页面骨架固定为 `.n-page > .n-header + .n-body`，公共样式在 `src/styles/common.css`。
- 图表统一走 `src/utils/canvas.ts` 的 `getChartCtx()`，不要自己判断端差异。
- 数据逻辑放 `src/logic/` 与 `src/stores/`，不要写进组件的模板表达式里。

## 提交信息

参考仓库现有历史，用 `type: 说明` 的形式，type 取 `feat` / `fix` / `chore` / `docs` / `refactor`：

```
fix: 修复小程序导出时文件名中文乱码
feat: 月报支持导出 CSV
```

一次提交只做一件事，避免把格式化改动和功能改动混在一起。

## Pull Request

1. 从 `main` 切分支：`git switch -c fix/xxx`
2. 一个 PR 只解决一个问题；关联的 issue 在描述里写 `Closes #123`
3. 描述里说明：改了什么、为什么改、怎么验证的（跑了哪端构建 / 真机还是模拟器）

如果改动涉及云函数，请在 PR 里注明需要重新上传哪个云函数——仓库里的云函数代码不会自动部署。

## 许可证

本项目以 [AGPL-3.0](./LICENSE) 授权。提交 PR 即表示你同意以同一协议发布你的贡献。
