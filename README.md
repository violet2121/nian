# nian

#### 介绍
{**以下是 Gitee 平台说明，您可以替换此简介**
Gitee 是 OSCHINA 推出的基于 Git 的代码托管平台（同时支持 SVN）。专为开发者提供稳定、高效、安全的云端软件开发协作平台
无论是个人、团队、或是企业，都能够用 Gitee 实现代码托管、项目管理、协作开发。企业项目请看 [https://gitee.com/enterprises](https://gitee.com/enterprises)}

#### 软件架构
软件架构说明


#### 安装教程

1.  xxxx
2.  xxxx
3.  xxxx

#### 问题排查

- **Node 版本**：`@dcloudio/vite-plugin-uni` 要求 Node `>=22.12.0`。若出现 `EBADENGINE` 警告或构建 / HMR 异常，先用 `node -v` 确认版本，再用 fnm（或 nvm）切到 22：

  ```bash
  fnm install 22 && fnm default 22
  node -v
  npm install
  ```

  当前仓库暂未提交 `.nvmrc`，建议本地固定 Node 22；如需团队统一，可补充 `.nvmrc`（内容 `22`）和 `package.json` 的 `engines` 字段。

- **依赖版本**：`@dcloudio/*`、`vue`、`pinia`、`typescript`、`vite`、`vue-tsc`、`tailwindcss` 已精确锁定版本；`vue-i18n`、`@dcloudio/types`、`autoprefixer`、`postcss` 仍为 `^` 范围版本。项目已提交 `package-lock.json`，请使用 `npm ci` 安装，不要用 `npm install` 重算依赖树。

- **暂不锁定范围版本**：如需完全可复现，可将上述 `^` 依赖改为精确版本，并执行 `npm config set save-exact true` 后再安装。

#### 使用说明

1.  xxxx
2.  xxxx
3.  xxxx

#### 参与贡献

1.  Fork 本仓库
2.  新建 Feat_xxx 分支
3.  提交代码
4.  新建 Pull Request


#### 特技

1.  使用 Readme\_XXX.md 来支持不同的语言，例如 Readme\_en.md, Readme\_zh.md
2.  Gitee 官方博客 [blog.gitee.com](https://blog.gitee.com)
3.  你可以 [https://gitee.com/explore](https://gitee.com/explore) 这个地址来了解 Gitee 上的优秀开源项目
4.  [GVP](https://gitee.com/gvp) 全称是 Gitee 最有价值开源项目，是综合评定出的优秀开源项目
5.  Gitee 官方提供的使用手册 [https://gitee.com/help](https://gitee.com/help)
6.  Gitee 封面人物是一档用来展示 Gitee 会员风采的栏目 [https://gitee.com/gitee-stars/](https://gitee.com/gitee-stars/)
