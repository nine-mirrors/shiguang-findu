# 拾光 FindU 校园失物招领平台 — 存量梳理与优化建议

| 项 | 内容 |
|---|---|
| 仓库 | shiguang-findu（团队注册 ID `registration40eeb8be…`，本地路径 `/workspace/shiguang-findu-d8pvqzt0`） |
| 分支 / 提交 | 当前检出 `trae/agent-4aba3fa6f85a9d90`；`main` 与 `origin/main` 存在；全仓仅 1 个提交 `abc6a82`（2026-05-19，提交信息「ok，开始ppt」），无 tag、无 PR 记录 |
| 工作区状态 | `git status` 干净（0 处改动），除本报告外未写入任何文件 |
| 代码规模 | `src` 下 61 个文件，约 17,994 行（`.vue` 38 个 / `.js` 22 个 / `.css` 1 个） |
| 扫描方式 | 全量静态阅读 + 引用关系校验（自写脚本校验 60 个模块的 import 说明符，未解析 0 处）+ 依赖版本核对 `package-lock.json` |
| 未执行 | `npm install` / `npm run build` / `npm run preview` 均未执行（只读要求，且仓库无 `node_modules`）。因此「能否构建成功」是静态结论，非实测 |
| 结论口径 | 每条判断均附 `文件:行号`；标注「推断」的为逻辑链推导，标注「实测」的为脚本/命令输出 |

---

## 0. 一页结论

这是一个**已经对接真实后端接口、但工程化程度很低**的 Vue 3 单页应用：业务页面齐全（14 个用户页 + 6 个后台页），API 封装规范度尚可，但存在 **3 个会导致页面直接报错或流程走不通的 P0 缺陷**、**约 750 行完全无引用的死代码**、**5 处重复的图片地址拼接、6 处重复的响应归一化、3 处重复的按钮防重逻辑**，以及 **0 个测试、0 份 README / 环境变量样例、0 条 lint 规则**。

P0 清单（建议立即止血，理由见 §3.1）：

| ID | 一句话问题 | 关键证据 |
|---|---|---|
| P0-1 | 个人中心调用了 Store 未导出的方法，资料加载/保存必然抛 `TypeError` | `src/pages/Profile.vue:101`、`src/stores/user.js:147-165` |
| P0-2 | 后台首页 catch 分支调用了未导入的 `ElMessage`，异常时会再抛 `ReferenceError` | `src/pages/AdminDashboard.vue:77`（该文件无 `element-plus` 导入，`1-8` 行） |
| P0-3 | 网络错误时跳转 `/network-error`，但该路由不存在，实际落到 404 页 | `src/api/request.js:126`、`src/router/index.js:18-211`（无该路由） |
| P0-4 | 401 只清 `localStorage` 不清 Pinia，被路由守卫弹回首页，登录页进不去 | `src/api/request.js:134-137`、`src/stores/user.js:8-13`、`src/router/index.js:257-259` |
| P0-5 | 发布表单缺少必填字段 `visibility`，提交恒为 `undefined` | `src/pages/Publish.vue:33-47`（无该字段）、`src/api/item.js:79` |

次要但确定的构建/部署断点：`deploy.sh` 与 `nginx.conf` 目录约定不一致（`deploy.sh:40,48` vs `nginx.conf:5`）、`docker-compose.yml:9` 未构建就 `preview`、仓库无 `.env*` 而 `vite.config.js:5-12` 无 `proxy` 且 `request.js:7` 依赖 `VITE_API_BASE_URL`。

---

## 1. 项目现状

### 1.1 项目定位

校园失物招领平台前端（SPA），双角色单仓：学生侧「发布 → 审核 → 大厅 → 认领 → 交接」，管理侧「内容审核 / 认领核验 / 滞留运营 / 认证风控 / 数据分析」。需求基线是仓库内自带的 `FindU校园失物招领平台需求文档_优先级版V2.9.md`（73 KB，含第一/第二优先级划分）。

- 定位证据：`index.html:6`（标题「FindU 校园智能失物协寻平台」）、`src/layouts/UserLayout.vue:9-17`（用户侧导航）、`src/layouts/AdminLayout.vue:14-50`（后台五大模块）。
- 版本号：`package.json:3` 声明 `"version": "8.0.0"`，与需求文档 V2.9 不同源，**版本口径不可信**。

### 1.2 目录结构

```
/workspace/shiguang-findu-d8pvqzt0
├── index.html                 # 唯一入口，注意 favicon 路径写错（见 P1-11）
├── vite.config.js             # 只有 vue 插件 + @ 别名，无 proxy / 无 build 配置
├── jsconfig.json              # 仅编辑器路径提示，checkJs:false
├── package.json               # 7 个依赖全部 "latest"，无 lint / test 脚本
├── deploy.sh / docker-compose.yml / nginx.conf   # 三套互不自洽的部署方式
├── FindU...V2.9.md            # 需求文档（事实上的唯一"设计文档"）
├── public/logo_v2_2.jpg       # 仅一个静态资源
└── src/
    ├── main.js                # 手动逐组件注册 Element Plus（约 90 行样板）
    ├── App.vue                # 全局 keep-alive + 页面过渡
    ├── api/        (12)       # request.js 拦截器 + 11 个按域拆分的接口模块 + mockData/lostFound 死代码
    ├── stores/     (1)        # user.js（唯一 store）
    ├── router/     (1)        # 单文件路由 + 守卫
    ├── layouts/    (2)        # UserLayout / AdminLayout
    ├── pages/      (20)       # 用户 14 + 后台 6
    ├── components/ (13)       # 其中 3 个无任何引用（见 §3.3）
    ├── utils/      (6)        # 其中 3 个无任何引用
    ├── constants/  (1)        # api.js 无任何引用，且路径与 api/*.js 不一致
    └── assets/styles.css      # 全局样式仅 110 行
```

结构上「api / stores / router / layouts / pages / components / utils」分层清晰，但 `constants/`、`utils/` 有大量未接线模块，`pages/` 单文件体量失控：

| 文件 | 行数 | 说明 |
|---|---|---|
| `src/pages/AdminRisk.vue` | 1593 | 认证审核 + 黑名单 + 用户搜索三个业务塞在一个文件 |
| `src/pages/AdminReview.vue` | 1171 | 内容审核 + 认领审核两个业务塞在一个文件 |
| `src/pages/AdminOperations.vue` | 954 | 交接 + 滞留 + 公告 + 争议 + 分类管理五个业务塞在一个文件 |
| `src/pages/Publish.vue` | 849 | 表单 + 草稿 + 编辑 + 预览 |
| `src/api/lostFound.js` | 543 | 全量 mock 实现，**已无任何引用** |

### 1.3 技术栈与依赖

| 类别 | 选型 | 实际锁定版本（`package-lock.json`） | 证据 |
|---|---|---|---|
| 框架 | Vue 3（`<script setup>` 组合式） | 3.5.34 | `package.json:14` |
| 构建 | Vite + `@vitejs/plugin-vue` | 8.0.12 / 6.0.6 | `package.json:12-13` |
| 路由 | vue-router（`createWebHistory`） | 5.0.6 | `package.json:15`、`src/router/index.js:16` |
| 状态 | Pinia（仅一个 store，setup 写法） | 3.0.4 | `package.json:16`、`src/stores/user.js:7` |
| UI | Element Plus（手动按需注册组件 + 单独引样式） | 2.14.0 | `package.json:17`、`src/main.js:3-58` |
| 请求 | axios（全局拦截器） | 1.16.0 | `package.json:18`、`src/api/request.js:6-12` |
| 语言 | 纯 JavaScript，无 TypeScript | — | `jsconfig.json:11`（`checkJs:false`） |
| 测试 | **无**（无 vitest/jest、无 test 脚本、无测试文件） | — | `package.json:6-10` |
| 规范 | **无**（无 ESLint / Prettier / EditorConfig / commitlint） | — | 根目录无相关配置 |

依赖问题：

1. **全部 `"latest"`**（`package.json:12-18`）。锁文件兜住了当前安装，但任何一次 `rm -rf node_modules && npm i` 或 CI 无锁安装都可能拉到不兼容的大版本（例如 vue-router 已到 5.x、Vite 已到 8.x），属于不可复现构建风险。
2. **构建工具被放进 `dependencies`**：`vite`、`@vitejs/plugin-vue`（`package.json:12-13`）应为 `devDependencies`，会污染生产依赖树。
3. `devDependencies` 为空（`package.json:20`），没有类型检查、lint、测试任何一环。

### 1.4 构建与运行方式

`package.json:6-10` 只提供三条脚本：

| 命令 | 实际行为 | 现状判断 |
|---|---|---|
| `npm run dev` | `vite --host 0.0.0.0` | **开箱不可用**：`src/api/request.js:7` 的 `baseURL` 取 `import.meta.env.VITE_API_BASE_URL \|\| ''`，而仓库无任何 `.env*` 文件（`.gitignore:7-11` 还把它忽略了，也没有 `.env.example`），`vite.config.js:5-12` 也没有 `server.proxy`。结果是所有 `/api/**` 请求打到 Vite dev server 自己身上直接 404。必须由使用者口头知道要手工配反向代理或环境变量 |
| `npm run build` | `vite build` | 静态检查未发现解析错误：自写脚本校验 60 个模块的 `@/` 与相对 import，**未解析数 0** |
| `npm run preview` | `vite preview --host 0.0.0.0` | 依赖 `dist/`，而 `dist` 被 `.gitignore:5` 忽略且仓库内不存在，**直接执行会因缺少产物失败** |

三套部署产物互不自洽：

| 方式 | 证据 | 问题 |
|---|---|---|
| 脚本部署 | `deploy.sh:48` 把 `dist/*` 拷到 `/var/www/shiguang-findu/`，但 `nginx.conf:5` 的 root 是 `/var/www/shiguang-findu/dist` | 静态目录多一层，Nginx 直接 404。**确定性缺陷** |
| Docker | `docker-compose.yml:9` 命令为 `npm install && npm run preview -- --port 80` | 没有任何 build 步骤，`preview` 无产物可服务；且以 root 起 80 端口；容器内 `working_dir: /app` 挂载全仓库，`node_modules` 也落进宿主目录 |
| Nginx | `nginx.conf:19-21` 有 SPA `try_files` 兜底，`nginx.conf:24-28` 的 `/api` 反向代理被注释掉 | 注释掉的反代意味着生产环境同样没有 API 转发，需额外网关，README 缺失导致无人知晓 |

### 1.5 代码规模分布

- 38 个 `.vue` 文件：`<style>` 合计 101,372 字符、`<script>` 129,082 字符、模板 120,457 字符 —— **样式体量与逻辑体量接近 1:1**，而全局样式仅 110 行（`src/assets/styles.css`），说明样式基本以「每页重写一份」的方式存在。
- 21 个类名在 ≥3 个文件中重复定义（`.actions` 11 次、`.item-grid` 8 次、`.panel` 4 次…），无设计令牌收敛。

---

## 2. 模块边界、调用关系与关键耦合点

### 2.1 分层与调用关系

```
main.js ──┬─ createPinia ── stores/user.js ──┬─ api/auth.js ─┐
          ├─ router/index.js ────────────────┤              │
          └─ 手动注册 26 个 Element Plus 组件 └─ api/user.js ─┤
                                                             ├─ api/request.js（axios 实例 + 双拦截器）
pages/*.vue ──┬─ 直接 import api 模块 ───────────────────────┘        │
              ├─ 直接读 utils/storage（localStorage）                  ├─ router（401/网络错误时反向调用）
              ├─ 各自实现响应归一化（12 处）                            └─ ElMessage（全局提示）
              └─ components/*（ItemCard / PhotoUploader / ClaimComparePanel …）
```

关键事实：**页面不经过任何 service/store 中间层，直接调用 api 模块；每个页面自行做响应归一化与错误提示**。这决定了「改一个后端字段名」需要改 N 个页面，而不是 1 个适配层。

### 2.2 路由边界

| 区域 | 路由 | 守卫策略 | 证据 |
|---|---|---|---|
| 游客页 | `/login` `/register` `/forgot-password` | `meta.guest`，已登录反向跳转 | `src/router/index.js:24-40`、`257-259` |
| 用户区 | `/home` `/items` `/items/:id` `/publish` `/my-posts` `/favorites` `/notifications` `/profile` `/verification` `/guide` | 父级 `meta.userArea`；子路由按需 `requiresAuth` | `src/router/index.js:47-125` |
| 后台 | `/admin/dashboard|items|claims|operations|overdue-items|announcements|disputes|risk|verifications|blacklist|analytics` | 父级 `adminOnly` | `src/router/index.js:127-205` |
| 兜底 | `/:pathMatch(.*)*` → NotFound | — | `src/router/index.js:206-210` |

路由层的三个结构性问题：

1. **同一路径注册两次**：`src/router/index.js:19-22` 定义 `/` → redirect `/home`，`src/router/index.js:46-49` 又定义 `/` 为 `UserLayout` 父路由。当前能工作，但依赖 vue-router 对重复 record 的匹配顺序，属于隐式契约。
2. **一个 URL 对应一个组件、靠 props 切 tab**：`AdminReview.vue` 被 `/admin/items` 与 `/admin/claims` 复用（`src/router/index.js:141-152`），`AdminOperations.vue` 被 4 条路由复用（`160-180`），`AdminRisk.vue` 被 3 条路由复用（`181-198`）。组件内部用 `props.tab` + `active` 本地状态维护（如 `src/pages/AdminRisk.vue:17-23`），URL 与内部 tab 会漂移。
3. **缺失路由**：`/network-error` 被请求层引用但无定义（`src/api/request.js:126` vs `src/router/index.js` 全文），`src/pages/NetworkError.vue` 成为不可达页面。

### 2.3 请求链路

```
页面 onMounted
  → api/xxx.js（纯 URL + 字段映射，无归一化）
  → api/request.js 请求拦截器：从 localStorage 取 token → Authorization: Bearer
  → 后端
  → 响应拦截器：直接 return response.data（request.js:105-112）
       ├─ 网络错误 → router.push('/network-error')（无此路由，P0-3）
       ├─ 401 → 清 localStorage token/user + 提示 + 跳登录（不清 Pinia，P0-4）
       ├─ 403 → 若判为封禁则仅提示，否则 window.location.href='/403'（整页刷新，与 router 跳转混用，request.js:84-88）
       └─ 其它 → 统一 ElMessage
  → 页面各自 normalizeList / getXxx 兼容 camelCase 与 snake_case
```

### 2.4 关键耦合点（改一处会牵连多处）

| # | 耦合点 | 表现 | 证据 |
|---|---|---|---|
| C1 | **请求层 ↔ 路由 ↔ 状态层三角依赖** | `request.js` 反向 import `router`；401 时改 `localStorage` 而不改 Pinia；路由守卫又依赖 Pinia 的 `token` | `src/api/request.js:4,76-88,134-137`；`src/stores/user.js:8-13`；`src/router/index.js:214-262` |
| C2 | **鉴权态有两个真源**：`localStorage` 与 Pinia | 同一 token 存在两处，`localStorage` 优先被请求层读取，Pinia 被菜单与守卫读取 | `src/api/request.js:92`、`src/stores/user.js:53-54`、`src/components/ItemCard.vue:32-34`（组件为判断登录既查 store 又查 storage） |
| C3 | **图片地址拼接规则散落 5 处** | 同一段 `getFullImageUrl` 逐字复制 5 份；需求文档 6.3.3 的 `/storage/...` 规则一旦变化需同步 5 个文件 | `src/components/ClaimComparePanel.vue:26-36`、`src/pages/AdminReview.vue:104-114`、`src/pages/ClaimApply.vue:54-64`、`src/pages/ItemDetail.vue:41-51`、`src/components/ItemCard.vue:57-67` |
| C4 | **响应结构归一化靠页面自觉** | `normalizeList` 同类实现 6 处；`utils/normalizers.js` 写了 8 个归一化函数却无人引用 | `AdminRisk.vue:67-72`、`AdminOperations.vue:117-122`、`AdminReview.vue:63-68`、`MyPosts.vue:55-60`、`Items.vue:81-86`、`Home.vue:24-29`；对照 `src/utils/normalizers.js:1-89` |
| C5 | **`props.tab` + 内部 `active` 双向状态** | 后台单页多 tab，URL 变更依赖 `props`，而组件内部另存 `active`，只能靠 `watch` 手工同步 | `src/pages/AdminOperations.vue:33`、`src/pages/AdminRisk.vue:17-23`、`src/router/index.js:158-180` |

---

## 3. 风险与问题

> 严重度：P0 = 必然报错/流程中断；P1 = 功能不符合需求或产生脏数据；P2 = 可维护性/性能/体验。

### 3.1 P0：必然报错或流程中断

| ID | 问题 | 证据 | 影响 |
|---|---|---|---|
| P0-1 | 个人中心调用 `userStore.setUser(...)`，但 store 的 `return` 中并未导出 `setUser` | 调用：`src/pages/Profile.vue:100-105`；定义但未导出：`src/stores/user.js:57-61`；导出清单：`src/stores/user.js:147-165` | `loadProfile()`（`Profile.vue:130-141`）在接口成功后执行到 `updateStoreUser` 必抛 `TypeError: userStore.setUser is not a function`，`saveProfile()`（`143-162`）同样。`try/finally` 无 `catch`，页面留下未处理的 Promise rejection，且全局用户态永远不刷新 |
| P0-2 | 后台首页使用了未导入的 `ElMessage` | `src/pages/AdminDashboard.vue:77`；该文件 `1-8` 行只 import 了 vue / utils / components / api，全文件无 `element-plus` | 接口失败时 `catch` 内再抛 `ReferenceError: ElMessage is not defined`，用户看不到任何错误提示，控制台栈被覆盖 |
| P0-3 | 网络错误跳转到不存在的路由 | 跳转：`src/api/request.js:124-128`；路由表无 `/network-error`：`src/router/index.js:18-211`；页面 `src/pages/NetworkError.vue` 全仓无引用 | 断网/超时时被 `/:pathMatch(.*)*`（`router/index.js:206-210`）接住，展示「页面不存在」，与需求文档 `2.1` 第 47 行要求的「接口异常提示」不符 |
| P0-4 | 401 清理不彻底，导致登录页被弹回 | 清 storage：`src/api/request.js:134-137`；store 只在初始化时读 storage：`src/stores/user.js:8-13`；守卫：`src/router/index.js:257-259` | 链式后果（推断，逻辑闭合）：token 过期 → 拦截器清 `localStorage` 并 `router.push('/login')` → 守卫发现 `userStore.isLogin` 仍为 `true`（Pinia 内存未清）→ 命中 `meta.guest` 分支 → 跳回 `/home`。用户表现为「点了没反应/反复被弹回首页」，刷新后才正常登出 |
| P0-5 | 发布表单无 `visibility` 字段，提交恒为 `undefined` | 表单定义：`src/pages/Publish.vue:33-47`（无 `visibility`）；提交映射：`src/api/item.js:79`、`104`；草稿 watch 里却引用它：`src/pages/Publish.vue:421` | 需求文档 `FindU...V2.9.md:385` 明确 `visibility` 为必填；后端若做非空校验则发布失败，若允许空则入库脏数据。同一字段在编辑分支（`item.js:104`）同样为 `undefined` |

### 3.2 P1：功能缺陷 / 与需求不符

| ID | 问题 | 证据 | 影响 |
|---|---|---|---|
| P1-1 | 取消确认弹窗产生未捕获 rejection | `src/pages/Profile.vue:184-196`、`214-222`、`236-240`（三处 `await ElMessageBox.confirm` 无 catch）；`src/components/ItemCard.vue:158-162`（`try/finally` 无 `catch`，且 `finally` 只复位 loading） | 用户点「取消」即控制台报 `Unhandled rejection: cancel`。同仓 `AdminReview.vue:369-373` 已有 `isDialogCancel` 正确范式，属范式未统一 |
| P1-2 | 表单校验失败被当作「提交失败」误报 | `src/pages/ClaimApply.vue:250-271`：`await formRef.value.validate()` 在 `try` 内，`catch` 统一 `ElMessage.error('提交申请失败，请重试')` | 少填一项就提示"提交申请失败"，误导用户重复提交 |
| P1-3 | 发布表单校验 rejection 无人处理 | `src/pages/Publish.vue:298-301`：`await formRef.value.validate()` 位于 `try` 之前，`submit` 整体无 `catch` | 校验失败时产生未处理 rejection；接口失败也仅靠全局拦截器提示，页面无兜底 |
| P1-4 | 大厅状态筛选项与后端枚举不一致 | 前端选项：`src/pages/Items.vue:265-270`（`open`/`claiming`/`completed`）；后端口径：`src/api/item.js:115-118`（`done` / `closed` / `open`）；需求要求「寻找中、待认领、认领中、已找回、已交接」：`FindU...V2.9.md:317` | 选「已完成」传 `completed`，后端若按 `done/closed` 过滤则结果为空；「待认领/已交接」无法筛 |
| P1-5 | 详情页只展示首图，未实现多图切换 | `src/pages/ItemDetail.vue:53-69`（只取 `images[0]`）、`225`（单 `<img>`）；需求：`FindU...V2.9.md:352`「支持多图切换、完整预览」 | 与需求不符；`ClaimApply.vue:84-96` 已实现多图数组，能力未复用 |
| P1-6 | 实名认证把「证件后四位」设为 always required | `src/pages/Verification.vue:112-118`；接口注释：`src/api/verification.js:40-42`（完整认证时可用） | 基础认证被强制要求证件信息，违背分级认证设计，用户无法提交基础认证 |
| P1-7 | 「领错归还」走新建 claim，且收集的 `claimId` 从未提交 | `src/pages/MyPosts.vue:19-25`（`claimId` 字段）、`181-187`（只提交 `itemId` 等）；`src/api/claim.js:13-15` 明确第一阶段不提交 `wrong_return`；需求 `FindU...V2.9.md:456` 同样将其列为第二优先级 | 归还申请与原认领无关联，管理员无法追溯；且 `itemId` 取自 `claim.item?.id`，后端不内联 item 时提交空值 |
| P1-8 | 比对面板通过 URL query 传 blob 预览图 | `src/components/ClaimComparePanel.vue:95-108`（`JSON.stringify(proofImages)` 进 query）；接收：`src/pages/ClaimApply.vue:233-242` | `PhotoUploader` 产出的是 `URL.createObjectURL` 的 blob URL（`PhotoUploader.vue:116`），跨路由后必然失效，用户"上传的比对照片"实际丢失；长 data 串进 URL 也有长度风险 |
| P1-9 | 公共接口白名单是死代码，401 处理无豁免 | 定义：`src/api/request.js:34-60`（`publicApis` 与 `isPublicApi`）；全文件仅在定义处出现，**从未被调用** | 游客浏览大厅/首页时若后端对公开接口也返回 401，会被直接清 token 并踢回登录，与白名单注释的意图相反 |
| P1-10 | 管理员角色判定来自可篡改的 localStorage | `src/stores/user.js:8-9`（初始化读 `storage.get('user')`）、`14`（`isAdmin`）；`src/router/index.js:245-249` | 任意用户改 `localStorage['findu_v8_user'].role='admin'` 即可进入全部 `/admin/**` 页面（仅前端拦截）。必须由后端强制鉴权，前端只能作为体验层 |
| P1-11 | favicon 路径错误 | `index.html:7`：`href="/public/logo_v2_2.jpg"` | Vite 的 `public/` 目录映射到站点根，正确应为 `/logo_v2_2.jpg`；现状请求 404 |
| P1-12 | 后台三个页面全量拉取后内存分页 | `src/pages/AdminReview.vue:296-299`（无分页参数）、`41`（`pageSize=5`）、`201-229`（切片）；`src/pages/AdminOperations.vue:189-204`（4 个接口全量）、`42-48` | 数据增长后首屏变慢、内存占用线性上升，且永远拿不到后端分页能力；`AdminReview` 每页 5 条却一次拉全表，比例失真 |

### 3.3 重复代码（可量化）

| 重复项 | 份数 | 位置 |
|---|---|---|
| 图片地址拼接 `getFullImageUrl` | 5 | `ClaimComparePanel.vue:26-36`、`AdminReview.vue:104-114`、`ClaimApply.vue:54-64`、`ItemDetail.vue:41-51`、`ItemCard.vue:57-67` |
| 响应列表归一化 `normalizeList/normalizeItems` | 6 | `AdminRisk.vue:67`、`AdminOperations.vue:117`、`AdminReview.vue:63`、`MyPosts.vue:55`、`Items.vue:81`、`Home.vue:24` |
| 分类归一化 `normalizeCategories` | 3 | `Home.vue:57-75`、`Items.vue:60-79`、`Publish.vue:162-178`（另 `utils/normalizers.js:32-50` 有第 4 份，未被引用） |
| 按钮防重 `getActionKey/isActionLoading/setActionLoading/runAction` | 3 | `AdminReview.vue:70-100`、`AdminOperations.vue:50-80`、`AdminRisk.vue:74-104` |
| 状态文案映射 | 5 | `ItemCard.vue:105-121`、`ItemDetail.vue:80-96`、`MyPosts.vue:95-125`、`AdminReview.vue:147-183`、`AdminOperations.vue:147-158` |
| 分类/地点常量（中文名硬编码） | 4 | `Home.vue:31-39`、`Items.vue:31-50`、`Publish.vue:49-68`、`mockData.js:7-8`（且地点文案互不一致：`Items.vue:41-50` 用「食堂」，`mockData.js:8` 用「一食堂/二食堂」） |
| 已写好但零引用的归一化工具 | 1 个文件 | `src/utils/normalizers.js:1-89`（8 个函数），被上述 6 份手写实现取代 |

### 3.4 死代码与隐式依赖

**完全无引用的文件（已用全仓 grep 逐一确认零命中）**

| 文件 | 行数 | 证据 |
|---|---|---|
| `src/api/lostFound.js` | 543 | 全量 mock 实现（含 `ensureData` 写 localStorage、`loginApi` 明文密码比对 `lostFound.js:78-84`、硬编码验证码 `123456` `lostFound.js:90`） |
| `src/api/mockData.js` | 116 | 仅被 `lostFound.js:2-5` 引用，随之一起成死代码；内含 `password: '123456'` 明文种子账号（`mockData.js:11-16`） |
| `src/constants/api.js` | 59 | 全仓无 import；且 `constants/api.js:43`（`/api/admin/items`）与真实使用 `api/admin.js:18`（`/api/admin/lost-found/items`）**路径不一致**，误用会直接 404 |
| `src/components/ErrorState.vue` | 59 | 无引用；需求文档 `2.1` 第 47 行把它列为第一优先级兜底组件 |
| `src/components/LoadingState.vue` | 112 | 无引用（实际统一用了 `AppLoading.vue`） |
| `src/components/ImageWithFallback.vue` | 131 | 无引用（图片兜底在 `ItemCard.vue:193-197` 各写一遍） |
| `src/utils/debounce.js` | 35 | 无引用；而搜索类输入都没有防抖 |
| `src/utils/touch.js` | 115 | 无引用（移动端手势能力整块废弃） |
| `src/utils/normalizers.js` | 90 | 无引用（见 §3.3） |

合计约 **1,260 行**无引用代码（其中 659 行是 mock 层）。这不只是"体积"，更是**误导成本**：新同学会以为存在 mock 模式可切换，实际页面全部直连真实接口。

**隐式依赖**

| # | 隐式依赖 | 证据 | 风险 |
|---|---|---|---|
| D1 | 后端字段命名同时兼容 camelCase 与 snake_case，靠页面手写 `x \|\| x_xxx` | `AdminReview.vue:116-167`、`AdminRisk.vue:108-129`、`AdminOperations.vue:128-145`、`Notifications.vue:29-128`、`MyPosts.vue:69-79` | 后端只需改一个字段名，前端需改 5 个文件；漏改则静默显示默认值（如「邮箱未返回」`AdminRisk.vue:110`） |
| D2 | 页面直接读 `localStorage` 判断登录 | `src/components/ItemCard.vue:32-34`、`src/pages/Publish.vue:10`（引入 storage 只为草稿） | 与 Pinia 形成双真源（见 C2），SSR/多标签页下不一致 |
| D3 | 请求层直接操作 `window.location` 与 `router` | `src/api/request.js:76-88,124-128` | 请求层与浏览器环境强绑定，无法在测试/SSR 中复用；403 用整页跳转、401 用 router 跳转，行为不统一 |
| D4 | 首页统计依赖列表接口条数 | `src/pages/Home.vue:109-143`：先请求 `page_size: 100` 再在前端 reduce 出分类/地点分布 | 超过 100 条后统计**静默失真**；且与 `getHomeStatisticsApi`（`api/item.js:46-48`）返回的统计字段混用，口径不清 |
| D5 | 全局 `keep-alive` 无 `include`，页面数据永不刷新 | `src/App.vue:3-9` | 后台审核完返回列表仍显示旧数据；所有访问过的页面组件常驻内存 |

### 3.5 性能隐患

| # | 问题 | 证据 | 影响 |
|---|---|---|---|
| E1 | 详情页为算"相似推荐"拉 100 条全量列表 | `src/pages/ItemDetail.vue:130-137` | 每看一个物品多一次 100 条请求；`utils/match.js:20-26` 同步遍历打分，主线程阻塞 |
| E2 | 大厅假分页 | `src/pages/Items.vue:19-20`（`page=1`、`pageSize=6`）、`56-58`（`slice`）、`116-119`（`page_size:100`） | 首屏请求 100 条只为渲染 6 条；`items.length` 超过 100 后分页器与真实总数不一致 |
| E3 | 发布页草稿 `deep watch` 逐字符写 localStorage | `src/pages/Publish.vue:408-430`（`deep: true` → `saveDraft`）、`236`（每次都 `JSON.stringify` 全量表单） | 长描述输入时每次按键触发同步写盘 + `hasDraft` 再读一次（`274-279`） |
| E4 | 后台三页全量加载 + 前端切片 | 见 P1-12 | 见 P1-12 |
| E5 | 全局动效与毛玻璃 | `src/App.vue:18-49`（页面过渡）、`src/assets/styles.css:70-90`、`UserLayout.vue:102`（`backdrop-filter`）、`ItemCard.vue:258-268` | 低端移动端掉帧；无 `prefers-reduced-motion` 兜底 |
| E6 | 图片无 `loading="lazy"`、无固定宽高 | `src/components/ItemCard.vue:193`、`src/pages/ItemDetail.vue:225` | 列表页 LCP 与布局抖动 |
| E7 | 调试日志留在生产代码 | `Home.vue:144,158-159,165,170-171,176,181`（含硬编码 `item.id === 7` 分支 `164,176`）、`AdminRisk.vue:409,418` | 控制台噪音；`id===7` 是明确的临时排查残留 |

### 3.6 测试与工程规范

| 项 | 现状 | 证据 |
|---|---|---|
| 单元/集成测试 | 无（0 个 `*.test.*` / `*.spec.*`，无 vitest/jest 依赖，无 `test` 脚本） | `package.json:6-10`、全仓 find 结果为空 |
| E2E | 无 | 同上 |
| Lint / 格式 | 无 ESLint / Prettier / EditorConfig / husky | 根目录仅 `deploy.sh` `docker-compose.yml` `nginx.conf` `jsconfig.json` `vite.config.js` `package.json` |
| 类型检查 | 无 TS，`jsconfig.json:11` 关闭 `checkJs` | — |
| 文档 | 无 README、无 `.env.example`、无 API 契约文件（只有散落在 `api/*.js` 注释里的接口说明） | 根目录清单；`.gitignore:7-11` 忽略所有 `.env*` |
| Git 习惯 | 全仓 1 个提交「ok，开始ppt」，无法追溯演进 | `git log` |
| 全局兜底 | 无 `app.config.errorHandler` / `window.onunhandledrejection` | `src/main.js:63-95` |

### 3.7 与需求文档 V2.9 的偏差（抽样 6 条）

| 需求 | 要求 | 现状 | 证据 |
|---|---|---|---|
| 6.5.1 表单字段 | `visibility` 必填 | 表单无此字段 | `FindU...V2.9.md:385` vs `Publish.vue:33-47` |
| 6.4 图片浏览 | 多图切换 + 大图预览 | 仅首图 + 单图 dialog | `FindU...V2.9.md:352` vs `ItemDetail.vue:53-69,225` |
| 6.3.1 状态筛选 | 寻找中/待认领/认领中/已找回/已交接 | 只有 open/claiming/completed | `FindU...V2.9.md:317` vs `Items.vue:265-270` |
| 2.1 前端兜底 | 404、Loading、接口异常提示、空状态 | 404 与空状态有；异常页无路由（P0-3）；3 个兜底组件未接线 | `FindU...V2.9.md:47` vs `router/index.js`、`ErrorState.vue`、`LoadingState.vue` |
| 6.7.2 认领字段 | `wrong_return` 不进第一阶段 | 我的发布页可直接发起 | `FindU...V2.9.md:456` vs `MyPosts.vue:181-187` |
| 7.1 分级认证 | basic / full 分级 | 证件后四位一律必填（P1-6） | `FindU...V2.9.md:665-676` vs `Verification.vue:112-118` |

---

## 4. 分阶段优化路线

排序原则：**先修「必然报错」，再收「结构债」，最后做「体验增益」**。每项给出改动范围（文件级）、收益、风险与回滚方式。

### 阶段 A：止血（不动架构，只修确定故障）

| # | 事项 | 改动范围 | 收益 | 风险 | 回滚 |
|---|---|---|---|---|---|
| A1 | 导出 `setUser`，或让 `Profile.vue` 改调 `fetchProfile(true)` | `src/stores/user.js:147-165`（导出）/ 或 `src/pages/Profile.vue:100-105`（改调用） | 修复个人中心必崩（P0-1）。**建议导出**，因为 `updateProfile`（`user.js:125-135`）已是 store 内既有能力，导出更符合"单一真源" | 极低：仅加一个导出 | 还原该行 |
| A2 | 补 `ElMessage` 导入 | `src/pages/AdminDashboard.vue:1-8` | 修复后台首页错误提示失效（P0-2） | 极低 | 还原 import |
| A3 | 二选一：新增 `/network-error` 路由，或把跳转改为 `ElMessage` + 原地重试 | `src/router/index.js`（加一条路由）或 `src/api/request.js:124-128` | 修复断网落到 404（P0-3）；同时让 `NetworkError.vue` 可达 | 低：新增路由不影响既有匹配（需放在 catch-all `:206-210` 之前） | 删除该路由 |
| A4 | 401 时同时清 Pinia：在拦截器里调 `useUserStore().clearAuth()`，并让 store 暴露 `clearAuth`（已导出） | `src/api/request.js:129-140` | 修复"登不出去/被弹回首页"（P0-4）。注意 `request.js` 已在 `4` 行 import router，需避免循环依赖，建议用 `router.currentRoute` 判断或在 `main.js` 注入 | 中：`api → stores → api` 可能形成环（`stores/user.js:3-4` 已 import api/auth，而 api/auth → request → stores 会成环）。**推荐替代方案**：在 `request.js` 里只发出自定义事件 / 调用注册进来的回调，由 `main.js` 绑定 store 清理 | 还原拦截器 |
| A5 | 发布表单补 `visibility`（默认 `public`，或明确隐藏） | `src/pages/Publish.vue:33-47`、`421` | 修复发布字段缺失（P0-5），对齐需求 6.5.1 | 低：需确认后端枚举值（`public` / `private`），建议先向后端确认再落 | 移除该字段 |
| A6 | 修部署路径与容器命令 | `deploy.sh:40,48` 或 `nginx.conf:5`（二者取一）；`docker-compose.yml:9` 增加 `npm run build &&` | 让部署链路真正可跑（§1.4 三个断点） | 低，但 `deploy.sh` 会用 sudo 操作 `/var/www`，**执行前需人工确认目标机** | 保留旧脚本副本 |
| A7 | 补 `.env.example` + `vite.config.js` 的 `server.proxy` | 新增 `.env.example`（需同步改 `.gitignore:7-11` 的忽略规则）、`vite.config.js:5-12` | 让 `npm run dev` 开箱可用，明确 `VITE_API_BASE_URL` 契约 | 低：proxy 只在 dev 生效 | 删除 proxy 段 |
| A8 | 修 favicon 路径 | `index.html:7` | 消除 404 请求 | 无 | 还原 |

阶段 A 验收口径：`npm run dev` 起服务后，游客可浏览首页/大厅、登录后进个人中心不报错、断网时提示"网络异常"而非 404、发布提交 payload 含 `visibility`。

### 阶段 B：结构优化（建立单一真源，消重复）

| # | 事项 | 改动范围 | 收益 | 风险 | 回滚 |
|---|---|---|---|---|---|
| B1 | 抽出 `src/utils/media.js`（或 `composables/useImageUrl.js`）承载图片拼接 | 新增 1 文件 + 改 5 处调用：`ClaimComparePanel.vue:26-36`、`AdminReview.vue:104-114`、`ClaimApply.vue:54-64`、`ItemDetail.vue:41-51`、`ItemCard.vue:57-67` | 图片规则单点维护（C3），删约 50 行 | 低：纯函数等价替换。须覆盖三种分支（`/storage/`、`storage/`、裸路径）各 1 条回归 | 保留各文件原函数并逐个替换，出问题按文件回退 |
| B2 | 启用 `utils/normalizers.js`，统一响应归一化 | 复用 `src/utils/normalizers.js:1-89`；替换 6 处 `normalizeList`（`AdminRisk:67`、`AdminOperations:117`、`AdminReview:63`、`MyPosts:55`、`Items:81`、`Home:24`）；`normalizers.normalizeDashboard` 可直接替换 `AdminDashboard.vue:22-36` 与 `Home.vue:137-143` | 后端字段变更只改 1 处（D1），删约 60 行 | 中：归一化函数对 `data/list/items` 的猜测顺序有差异，需逐页比对返回结构；建议先加 `console.assert` 观测一轮再删旧函数 | 旧函数保留在同文件注释/或特性开关一轮 |
| B3 | 抽 `useActionGuard()` 组合式函数 | 新增 1 文件 + 改 3 处：`AdminReview.vue:70-100`、`AdminOperations.vue:50-80`、`AdminRisk.vue:74-104` | 防重逻辑统一（含 `isDialogCancel` 处理范式），删约 60 行 | 低 | 同上 |
| B4 | 统一状态文案映射到 `src/constants/itemStatus.js` | 新增 1 文件 + 改 5 处（`ItemCard:105-121`、`ItemDetail:80-96`、`MyPosts:95-125`、`AdminReview:147-183`、`AdminOperations:147-158`）；同时把 `Items.vue:265-270` 的筛选值改为后端真实枚举 | 状态口径一处定义，顺带修 P1-4 | 中：需先与后端确认 `open/claiming/handover_pending/done/closed` 全量枚举，**这是前后端契约动作，需要用户/后端拍板** | 保留旧映射 |
| B5 | 删除死代码 | 删除 `src/api/lostFound.js`、`src/api/mockData.js`、`src/constants/api.js`、`src/components/ErrorState.vue`、`LoadingState.vue`、`ImageWithFallback.vue`、`src/utils/debounce.js`、`touch.js`、`normalizers.js`（B2 若复用则保留）；同步清理 `Home.vue:144-181` 调试日志与 `AdminRisk.vue:409,418` | 减约 1,260 行，消除"存在 mock 模式"的误导与明文口令（`mockData.js:11-16`） | 中：删除前必须再跑一次全仓引用校验（本次已用脚本验证 0 引用，但建议合并前复验）；`lostFound.js` 是唯一完整业务逻辑参考，**建议先归档到 docs 或分支再从主干删** | Git revert 即可（单提交可回滚） |
| B6 | 拆分后台超大页面 | `AdminRisk.vue`（1593 行 → 认证审核 / 黑名单 / 用户搜索 3 个组件）、`AdminReview.vue`（1171 → 内容审核 / 认领审核）、`AdminOperations.vue`（954 → 交接 / 滞留 / 公告 / 争议 / 分类） | 单文件可读性与并行开发能力大幅提升 | **高**：三个文件是全仓最复杂逻辑，拆分会牵动 `props.tab` 机制（C5）。建议先做 B1-B5 建立工具层，再按 tab 逐个抽组件，一次只抽一个 tab 并保留原文件开关 | 保留原文件，新组件灰度切换；单 tab 回退成本低 |
| B7 | 修 401/403 与路由跳转一致性 | `src/api/request.js:76-88`（403 改 `router.push`）、`129-140` | 消除整页刷新，行为统一（D3） | 低 | 还原 |
| B8 | 移除全局 `keep-alive` 或加 `include` 白名单 | `src/App.vue:3-9` | 修 D5：后台数据不再陈旧；内存不再常驻 | 中：会影响页面滚动位置与动效体验，需与产品确认"是否要保留返回态" | 还原 `keep-alive` |
| B9 | 锁定依赖 + 补工程基线 | `package.json:12-20` 去 `latest`、把 `vite`/`plugin-vue` 移到 devDependencies；新增 ESLint + Prettier + `npm run lint`；`jsconfig.json:11` 可先保持 `checkJs:false` | 构建可复现，风格可自动校验 | 低-中：首次 lint 会产生大量告警，建议分目录渐进启用 | 还原配置 |
| B10 | 补最小测试集 | 新增 vitest + 仅覆盖纯函数：`utils/format.js`、`utils/match.js`、新 `media.js`、新 `normalizers` 归一化 | 给 B1-B4 的重构上安全网（当前 0 测试，任何重构都无回归能力） | 低：只加不改 | 删除测试目录 |

> B10 建议**提前到 B1 之前**执行，否则 B1-B4 的重构没有任何自动化回归保障。

### 阶段 C：体验提升（需求对齐 + 性能）

| # | 事项 | 改动范围 | 收益 | 风险 | 回滚 |
|---|---|---|---|---|---|
| C1 | 详情页多图切换 + 大图预览 | `src/pages/ItemDetail.vue:53-69,225`（复用 `ClaimApply.vue:84-96` 的多图逻辑） | 对齐需求 6.4（P1-5） | 低 | 还原为单图 |
| C2 | 大厅改真分页 + 搜索防抖 | `src/pages/Items.vue:19-20,56-58,115-119,236-242`（`page/page_size` 交后端，输入加 debounce） | 修 E2：首屏请求量从 100 降到 6-12；总量与分页器一致 | 中：依赖后端支持 `total` 返回字段，**需后端确认** | 保留前端切片作为兜底 |
| C3 | 首页统计改由统计接口出，不再拉 100 条 | `src/pages/Home.vue:106-155`（只用 `getHomeStatisticsApi`，失败才降级） | 修 D4：统计不再静默失真；首页请求量下降 | 中：需后端 `home/statistics` 提供分类/地点分布字段，**需后端确认字段** | 保留当前降级分支 |
| C4 | 后台三页改服务端分页/筛选 | `AdminReview.vue:296-319`、`AdminOperations.vue:189-211` | 修 P1-12 / E4 | 中-高：需后端接口支持 `page/page_size/status/keyword`，且现有"统计卡片点选筛选"交互要重做 | 保留前端切片 |
| C5 | 发布草稿节流 | `src/pages/Publish.vue:408-430`（改 `debounce` 300-500ms；`utils/debounce.js` 此时正好可用） | 修 E3：按键级写盘改为停止输入后一次 | 低 | 还原 watch |
| C6 | 确认弹窗统一走 `isDialogCancel` 范式 | `Profile.vue:184,214,236`、`ItemCard.vue:158` | 修 P1-1：控制台干净 | 低 | 还原 |
| C7 | 校验/提交错误分离 | `ClaimApply.vue:250-271`、`Publish.vue:298-320` | 修 P1-2 / P1-3：不再误报"提交失败" | 低 | 还原 |
| C8 | 图片懒加载与骨架占位 | `ItemCard.vue:193`、`ItemDetail.vue:225`、`Favorites.vue:60-69` | 修 E6 | 低 | 还原 |
| C9 | 弱化动效，支持 reduced-motion | `App.vue:18-49`、`assets/styles.css:70-90` | 修 E5 | 低 | 还原 |
| C10 | 补 README / 环境变量 / 接口契约文档 | 新增 `README.md`（启动、环境变量、目录约定）、`.env.example`、把 `api/*.js` 顶部注释汇总为契约表 | 新人上手成本；当前唯一"文档"是 73 KB 需求文档 | 无 | 删除 |

---

## 5. 建议执行顺序

1. **A1-A5**（5 处必崩/必错，改动面极小）→ 立刻降低演示风险。
2. **A6-A8**（部署与开发环境）→ 保证"能跑起来"，否则后续所有验证都是空谈。
3. **B10 → B1 → B2 → B3 → B4**（先有回归网，再收重复）→ 每步都是"删代码 + 换调用"，可独立验证。
4. **B5**（删死代码）→ 放在 B2 之后，避免"复用 `normalizers.js` 前就删掉"。
5. **B7-B9**（行为与工程基线）。
6. **B6**（拆后台大页）→ 依赖 B1-B5 已建好工具层，风险最高，放最后。
7. **C1-C3**（用户可见的体验/正确性）→ 需后端配合字段，先谈契约再动手。
8. **C4-C10**（性能与体验长尾）。

需要用户/后端拍板的三件事（**属于契约决策，不能由前端单方面定**）：

1. 大厅与后台的筛选/分页参数命名（`page/page_size` vs `pageSize`）、状态枚举全量取值（`open/claiming/handover_pending/done/closed`）。
2. `home/statistics` 是否提供分类与地点分布，还是继续前端聚合。
3. `visibility` 的合法取值（`public` / `private` / 其他）与后端是否强制校验。

---

## 附录 A：本次证据的核验方法

| 结论 | 核验手段 |
|---|---|
| 死代码 0 引用 | 对 9 个候选文件逐一 `grep -rn` 全仓（含 `.vue` 模板标签与动态 `import()`），全部 0 命中 |
| import 全部可解析 | 自写 Node 脚本扫描 60 个模块的 `@/` 与相对说明符，尝试 `原路径/.js/.vue/.json/index.*`，未解析数 0 |
| Store 方法未导出 | 对比 `stores/user.js:147-165` 的 `return` 清单与全仓 `userStore.*` 调用点（`setUser` 仅 1 处调用、0 处导出） |
| `ElMessage` 未导入 | 全仓脚本检测「使用 `ElMessage.` 但无 `element-plus` 具名导入」的文件，仅命中 `AdminDashboard.vue` |
| `/network-error` 无路由 | `grep -rn "network-error"` 仅命中 `request.js:125-126` 与 `NetworkError.vue` 自身样式类 |
| 版本与规范 | 读取 `package-lock.json` 的 `packages['node_modules/*'].version`；`ls` 根目录确认无 eslint/prettier/tsconfig |
| 重复代码计数 | 按函数名/类名粒度 grep 统计，并逐个打开确认实现等价（非同名不同义） |

## 附录 B：本次未做的事

- 未执行 `npm install` / `build` / `dev` / `preview`，未验证运行时表现（仓库无 `node_modules`，且任务要求只读）。
- 未做安全渗透测试（如 XSS、越权接口实测），仅指出 P1-10 这类**前端层面**的角色可篡改风险；后端鉴权正确性不在本仓范围内。
- 未逐条比对 73 KB 需求文档全部条款，§3.7 为抽样 6 条。
- 未评估视觉设计还原度（属体验评审，不属于架构梳理）。
- 未修改任何代码、未提交、未推送、未部署；唯一新增文件是本报告。
