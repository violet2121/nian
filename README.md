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

#### uniCloud 云开发（微信登录）

项目后端使用 uniCloud（支付宝云空间）。微信登录的 AppSecret 只存于云函数，前端不持有。

> 重要：本项目用 `uniCloud-alipay` 目录（支付宝云）。云函数调用依赖 HBuilderX 注入服务空间信息，用 `npm run dev:mp-weixin` 这类纯 CLI 方式构建出的产物里没有 `uniCloud` 对象，调用会报「uniCloud 不可用」。请用 HBuilderX 打开本项目并「运行到小程序模拟器」。

##### 一、uniCloud 侧操作步骤（简略）

1. 注册并登录 DCloud 账号，完成实名认证（[unicloud.dcloud.net.cn](https://unicloud.dcloud.net.cn)）。
2. 在 HBuilderX 中：右键项目根目录 →「创建 uniCloud 云开发环境」→ 选择「支付宝云」空间。代码目录已含 `uniCloud-alipay`，HBuilderX 会自动识别。
3. 依次右键 `uniCloud-alipay/cloudfunctions` 下的 `login`、`get-profile`、`update-profile`、`h5-callback`、`submit-feedback`、`register`、`password-login`、`backup-data`、`restore-data` →「上传部署」。
4. 云数据库：**必须先把表建出来**（云函数不会自动建表）。项目已在 `uniCloud-alipay/database/` 放好 5 个 schema（`users`、`sessions`、`accounts`、`feedbacks`、`backups`，权限全为「仅管理端可读写」）。在 HBuilderX 中右键 `database` 目录 →「上传所有 DB Schema」即可自动建表；也可以在控制台用「创建空表」逐个新建（集合 = 数据表，同一概念）。
5. 云存储：`avatars/` 头像上传需要云存储权限允许客户端上传，否则小程序「完善资料」上传头像会静默失败。
6. （仅 H5 扫码登录需要）为 `h5-callback` 云函数开启「云函数 URL 化」，得到 https 回调地址。

##### 二、项目中需要配置（详细）

1. **云函数微信凭据（AppID / AppSecret，放服务端）**
   - 打开 `uniCloud-alipay/cloudfunctions/login/index.js`，填写 `WX_CONFIG`：
     - `'mp-weixin'.appid / 'mp-weixin'.secret`：小程序（公众平台 → 开发管理 → 开发设置）
     - `app.appid / app.secret`：移动应用（开放平台，App 登录用）
     - `h5.appid / h5.secret`：网站应用（开放平台，H5 扫码用）
   - 打开 `uniCloud-alipay/cloudfunctions/h5-callback/index.js`，填写 `WX_CONFIG.h5` 和 `FRONTEND_URL`（你的 H5 正式地址）。
   - 更安全：把上述值放 uniCloud 控制台「云函数 → 配置 → 环境变量」，再用 `process.env.XXX` 读取（当前代码里 `mp.secret` 仍是硬编码，建议上线前迁移）。

2. **前端 H5 扫码配置（`src/config.ts`）**
   - `h5.appid`：网站应用 AppID。
   - `h5.redirectUri`：`h5-callback` 云函数 URL 化后的 https 地址。
   - 该域名需加入开放平台「网站应用」的授权回调域。

3. **小程序 AppID**
   - `src/manifest.json` 的 `mp-weixin.appid`（当前 `wx0000000000000000`，请确认是否为正式号，且与云函数 `WX_CONFIG.mp.appid` 一致）。

4. **头像昵称**
   - 小程序用 `open-type="chooseAvatar"` + `type="nickname"` 获取头像昵称；
   - 头像先上传到 uniCloud 云存储（`avatars/` 目录）得到 fileID，再随 `update-profile` 写入用户资料。

##### 三、接口约定

云函数统一返回 `{ code: 0, data }` 表示成功，`{ code: 1, message }` 表示失败。

| 云函数 | 入参 | 出参（data） |
| --- | --- | --- |
| `login` | `{ platform, code }` | `{ token, openid, unionid?, nickname?, avatarUrl? }` |
| `get-profile` | `{ token }` | `{ openid, nickname, avatarUrl, unionid? }` |
| `update-profile` | `{ token, nickname?, avatarUrl? }` | `{ openid, nickname?, avatarUrl? }` |
| `h5-callback` | URL 化 `?code=&state=` | 302 跳转回前端（带 token） |
| `submit-feedback` | `{ content, contact?, token? }` | `{ id }`（写入 `feedbacks` 集合） |
| `register` | `{ account, password }` | `{ token, uid, account, nickname }`（查重，写 `accounts` 集合） |
| `password-login` | `{ account, password }` | `{ token, uid, account, nickname }` |
| `backup-data` | `{ token, payload }` | `{ size, updatedAt }`（整包 JSON 写入 `backups` 集合，>10MB 拒绝） |
| `restore-data` | `{ token }` | `{ payload, updatedAt }`（读取当前用户云端备份） |

> 登录即注册（以 openid 为唯一身份）。如需用户名密码登录、手机号登录、找回密码等，可后续引入 uni-id 方案。

##### 四、后期目标数据同步（预留）

后续新增云函数 `sync-goals`（上传本地目标/心魔数据）与 `pull-goals`（拉取），数据存云数据库 `goals` 集合；前端在 `logic/` 与 `stores/` 层加同步入口即可，无需改动现有 UI。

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
