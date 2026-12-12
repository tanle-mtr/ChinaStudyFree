---
title: 更新日志
---

> 这里与仓库 [CHANGELOG.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/CHANGELOG.md) 自动同步，记录每个版本的新增、变更与修复。

本项目遵循 [Keep a Changelog](https://keepachangelog.com/) 的精神，版本号采用语义化版本（[SemVer](https://semver.org/lang/zh-CN/)）。

## [3.7.7] — 2026-12-12

**遗留 bug 清理**：把前次审计报过但没修的问题一次性处理掉。

### 数据安全 / 正确性
- **安卓进度数据竞争**：`safePut` 与 `gi/gs/gj/ga` 等 m 读写加实例锁，与后台线程的 `exportEnvelope` 同锁，避免并发 put 导致云端存档落后一节课。
- **自动同步节流误报成功**：指纹改为**上传成功后**才记录；网络失败/409 后不再因「内容未变」被跳过。
- **每日任务 id 跨端格式不一致**：安卓从 `0-30` 改为 `earnXP-30`（与 core 一致），并一次性迁移旧 `claimedQuests` key，堵住跨端往返无限刷宝石。
- **备份白名单补全**：新增 `perfectedLessons` / `claimedAchievements` / `leagueTier` / `leagueWeekKey`，段位不再回退、首满分不再重复领奖；tier 导入时白名单校验。
- **UTC 时间**：`nowIso()` 显式设 UTC（原来东八区把本地时间当 UTC，跨端时间线差 8 小时）。

### 其它修复
- `FLAT_CACHE` 移除 >8 全清逻辑，LRU 12 本真正生效（原来第 9 本就全丢，反复重新解析整本 JSON）。
- 并行下载只接受 HTTP 206；服务器忽略 Range 返回 200 时回退单线程，避免写出损坏文件。
- 存储统计与清理：下载临时文件不再重复计入 AI 缓存/日志，清理时也不再误删这两类。
- 空题目课程不再结算奖励（原来白拿 3 宝石并推进连胜）。
- 检查更新回调：View 已 detach 时不再写入，并移除重复堆叠的按钮。
- Web `LessonRunner` 短动画 setTimeout 统一登记，卸载时清空并跳过回调。

## [3.7.6] — 2026-12-03

**云存档端到端验证 + 跨端错题修复**。

### 测试
- 新增 `scripts/test-cloud-roundtrip.mjs`：上传真实 BackupEnvelope v1（含中文、emoji、错题、装扮、xp 历史）→ 下载 → 逐字段比对 → 乐观锁冲突 → 清理。实测全部通过。
- 验证 OAuth start / callback 错误分支 / deep link 回跳 / 存档鉴权 / 上传下载删除 / 乐观锁均正常。

### 修复
- **安卓→Web 错题本丢失**：安卓本地错题用 `question.id` 嵌套，Web `validateBackup` 要求顶层 `questionId`，导致安卓上传后 Web 端错题被全部丢弃。导出时补 `questionId`。
- **装扮 id 跨端不一致**：安卓导出的 `equipped` 默认值 `owl/light/default` 不是 Web 合法 id（`skin_default/theme_default/backdrop_default`），改为与 `DEFAULT_EQUIPPED` 一致。

## [3.7.5.1] — 2026-12-03

**OAuth 端到端测试修复**：非法 Bearer token 不再泄漏内部异常。

### 修复
- `apps/cloud/src/auth.ts` 的 `verifySession` 把验签与解析整段包进 try-catch。
  之前伪造 token（如 `Bearer fake.token`）会让 `b64urlDecode` 抛 `atob() invalid base64`，
  经 Worker 错误处理器冒泡成内部错误文案；现在统一当作无效会话返回 `loggedIn:false` / 认证失败。

## [3.7.5] — 2026-12-03

**登录体验优化**：GitHub 授权登录成为默认主路径，同步码降级为备用选项。

### 变更
- **Web / 桌面 / iOS**：云端同步卡片顶部改为醒目的「一键用 GitHub 授权登录」主按钮；同步码输入框默认折叠到「▸ 同步码（备用方式）」里，不再让人误以为必须手输 token。
- **安卓原生**：同步页未登录时显示大号主色「🐙 一键授权登录（推荐）」按钮；已登录显示账号与退出按钮；同步码区默认折叠，点标题才展开。
- 统一过时提示文案（原「请先设置同步码」改为引导授权登录）。
- 文档站 cloud-sync 页补充说明。

## [3.7.4] — 2026-12-03

**全面代码审计修复**：修复自动同步失效、身份切换丢档风险与多处边界 bug。

### 严重修复
- **Web 自动同步原本只在「我的」页工作**：`useAutoSync` 挂在 `CloudSyncCard` 内，用户在学习页答题时组件已卸载 → store 订阅消失 → 自动同步根本不触发。改为 `AutoSyncProvider` 挂到 layout 全局常驻，CloudSyncCard 改为消费 Context。
- **身份切换不刷新**：GitHub 登录/退出/改同步码后，`useAutoSync` 的 user 与云端时间戳不更新，导致乐观锁持续 409。新增 `refreshIdentity()` + `csf-identity-changed` 事件，身份变化时重置时间戳与内容指纹。
- **手动上传 expected=0 静默覆盖**：未探测过云端时间戳时直接传 0，会覆盖其它设备更新的存档。改为上传前先 GET 探测 `updatedAt`。
- **安卓同步码存档变孤儿**：用户先用同步码存档、再 GitHub 登录时，旧同步码存档不再可达。登录后自动调用 `/api/auth/bind` 迁移（后端保证不覆盖更新的档）。
- **同步码校验过松**：安卓端只判长度 ≥6，含空格/符号的码被服务端拒绝却让 UI 以为已登录。改为与后端一致的 6-64 位字母数字/`_`/`-`。

### 一般修复
- 自动同步加 generation 机制防慢请求覆盖新状态；网络失败自动重试 1 次（409 不重试）。
- 同步码输入防抖 600ms，避免每按一键就请求班级列表/触发绑定迁移。
- `BackupPlatform` 新增 `android`（core + Swift 镜像同步），android 存档不再被降级为 web 并记误导日志。
- 安卓退出 GitHub 登录时清除 `KEY_LAST_REMOTE`，避免拿 GitHub 身份的时间戳做同步码乐观锁。
- `StorageManagerCard`：SW 的 static cache 归入「界面静态缓存」而非「其它」；清理时按 `cache.delete()` 真实结果统计释放量。
- SW 版本号改为构建期按资源 hash 生成（原硬编码 v1 导致旧缓存永不失效、无限增长）；activate 只清理 `ctsf-` 旧版本缓存，离线时保留全部避免误删。
- 文档版本号对齐：README 与文档站下载页改为以 GitHub Releases 为准（当前 v3.7.3）。

## [3.7.3] — 2026-12-02

**修复「普通课程直接出题、看不到教学」的交付问题**。

### 背景
代码里两端早已实现「先教学后答题」（Web `IntroCard` / 安卓 `showKnowledgeIntro`），
3412 节课也全部带教学字段。但 GitHub Release 最新资产仍停在 v3.5.0，
用户装到的 APK 不含教学流程（或资产与代码不同步），于是表现为直接出题。

### 变更
- 新增 `scripts/validate-knowledge.mjs` + `npm run validate:knowledge`：
  校验 Web 每课独立 JSON 与安卓整本 JSON 的教学字段完整，缺任一课即失败。
- CI `data-build` job 增加该门禁，防止「教学数据丢失」和「Release 未带教学」回归。
- 发布 v3.7.3，把含完整教学流程的新 APK 交付到 GitHub Release。

## [3.7.2] — 2026-12-02

**性能优化与文档站扩充**。

### 性能
- **安卓内存**：`FLAT_CACHE`（扁平课时列表）由无限增长的 HashMap 改为 LRU 12 本，与教材缓存同步淘汰，避免 148 本全打开后累积数十 MB。
- **安卓主线程**：云存档 envelope 序列化（含 `xpHistory` 等大对象）从主线程移到后台单线程池，回调仍回主线程。
- **Web 首屏**：Service Worker 在 install 时读取构建期生成的 `sw-precache.json`，预缓存首页引用的 15 个 JS/CSS/字体资源；`cacheFirst` 优先命中预缓存，避免重复下载与重复存储。新增 `scripts/gen-sw-precache.mjs` 并接入 build 链。

### 文档站
- 新增 4 页：性能与存储、云端 API、游戏化系统详解、发布流程与产物（25 → 30 页）。
- 修正下载页过时的写死版本号，改为以 GitHub Releases 为准的动态表述。
- 导航/侧栏与首页 features 补充对应入口。

## [3.7.1] — 2026-12-02

**整体优化**：修复云同步边界问题，文档站补齐更新日志。

### 修复
- **安卓登录后不再误覆盖本机进度**：OAuth 回调原本下载了云端存档却提示"已同步到本机"（实际没导入），且可能在离开页面后异步回调失效；现在明确跳到同步页，由用户自主选择上传或下载，避免旧档覆盖新进度。
- **安卓自动同步节流**：5 秒内进度内容未变时合并重复上传（完成课程 + 离开页面会连续触发）；内容变了仍立即上传，不漏最后一次进度。
- **Web 自动同步身份切换**：GitHub 登录/退出后重置云端 `updatedAt`，避免拿旧时间戳做乐观锁导致 409。
- 安卓同步页统一身份提示文案（GitHub 登录用户不再误提示"请先设置同步码"）。

### 文档站
- 新增「更新日志」页（25 → 26 页），由 `npm run docs:sync-changelog` 自动从仓库 CHANGELOG 同步，相对链接自动重写为 GitHub 绝对链接；导航与指南侧边栏加入口。

## [3.7.0] — 2026-12-02

**安卓原生端接入 GitHub 登录，四端身份与数据完全互通**。

### 新增
- **安卓 GitHub 登录**（v3.7.0，versionCode 18）：用系统浏览器走 OAuth（无 WebView），`chinastudyfree://oauth` deep link 回跳；新增 `OAuthCallbackActivity` 接收 token 并存本地；`CloudSync` 请求带 `Authorization: Bearer`，身份哈希与 Web 同为 `sha256("gh:"+id)`——**同一 GitHub 账号四端共用一份云端存档**。同步码保留作匿名兼容入口。
- **Worker 支持 Bearer 鉴权**：`sessionFromRequest` 识别 `Authorization: Bearer`，`start/callback` 白名单支持 App deep link scheme（回调直接把 session token 交给 App，不设浏览器 cookie）。

## [3.6.0] — 2026-12-02

**云存档与缓存管理四端对齐**：安卓原生补上云端同步，Web/桌面/iOS 缓存清理对齐安卓分类。

### 新增
- **安卓原生云同步**（v3.6.0，versionCode 17）：新增 `CloudSync.java`（零依赖 HttpURLConnection + SHA-256 同步码，后台线程 + 主线程回调）与 `CloudSyncActivity`（同步码设置/随机生成/上传/下载/删除/自动同步开关）；`Progress` 新增 `exportEnvelope`/`importEnvelope`（BackupEnvelope v1 白名单字段，不上传 AI Key 等隐私数据）；完成课程自动上传；入口在「我的 → ☁️ 云端同步」与「设置」。仅 INTERNET 权限不变。
- **Web/桌面/iOS 缓存分类清理**：`StorageManagerCard` 对齐安卓 `StorageManager`——离线语音包 / 教材与课程缓存 / 界面静态缓存 / 其它过期缓存可单独清理，另有「一键清理全部缓存」；学习进度明确标「保留」且永不触碰。

### 变更
- 安卓与 Web 共用同一 `cstf-backup v1` 信封与 `api.tanle.cc.cd` 云端 API，跨端存档互通（Web 的 `platform:android` 会按兼容规则降级为 web，不影响导入）。
- README 8.0 更新四端功能对照说明。

## [3.5.1] — 2026-12-01

**云端后端上线**：Cloudflare Workers + D1 实现跨设备同步与班级报告，并接入 GitHub 登录。

### 新增
- **云端存档同步**（`apps/cloud/`）：`/api/snapshot` 上传/下载/删除，同步码 SHA-256 存储、`updatedAt` 乐观锁；`BackupEnvelope v1` 透传兼容。
- **GitHub 登录**：OAuth 授权 + HMAC-SHA256 签名 HttpOnly cookie（30 天），只取公开 id/login/avatar，不申请 scope、不存 token；登录后可「绑定同步码」迁移旧存档。
- **自动云同步**：Web「我的」页开关，进度/积分任一变动防抖 2 秒上传；离线失败静默降级。
- **班级报告**：建班/加入/我的班级/聚合报告，只返回统计不暴露个人存档。
- **文档站扩充**：新增「功能」栏目（教学理念/离线语音/云同步/班级报告）与 FAQ、隐私页，18 → 24 页。

### 变更
- API 域名统一为 `api.tanle.cc.cd`（与文档站/App 同站，cookie 可跨子域生效）；旧 `chinastudy-api.tanle.xyz` 已解绑。`*.workers.dev` 保留兜底。
- D1 schema 升级到 v2：`identity_hash` 统一身份（GitHub = `sha256('gh:'+id)`，匿名 = `sha256(同步码)`），新增 `github_users` 表。
- README 第七章两个后端 ⬜ 项改为 ✅。

## [3.5.0] — 2026-11-30

**三端功能对齐**：把安卓端的离线语音包与检查更新补齐到 Web / 桌面 / iOS。

### 新增
- **Web / 桌面个人中心**：离线语音包卡片（GitHub API 解析 latest 资产 → 原站+镜像并发测速 → 浏览器原生 `DecompressionStream` 解压 → 写入 Service Worker 的 `/audio/` 缓存；CORS 受限时可从本地 zip 安装）与检查更新卡片（`lib/update.ts` 按 `major.minor.patch` 比较 latest Release）。
- **iOS 交付端**：Capacitor `webDir` 从旧 `apps/lite/dist` 切到 `apps/web/out`，与 Web/桌面同源；CI iOS job 同步改用 `build:web`。
- **CI 自动发布**：`build-installers.yml` 新增 publish job，推送 `v*` tag 时把各平台资产以 ASCII 名自动挂到同名 Release（原有手工上传仍可用）。

### 变更
- 安卓升级 `versionCode 16 / versionName 3.5.0`，避免检查更新循环提示。
- 桌面 CI job 先建 `apps/desktop/src-tauri/bin/`，修复干净 checkout 下 Tauri 报 `resource path 'bin' doesn't exist`。
- CI 依赖安装去掉 `--ignore-scripts`（esbuild / rollup 的 postinstall 负责链接平台二进制）；`npm audit` 改为真门禁；dependabot 忽略 TypeScript 主版本（TS 7 不被 typescript-eslint 支持）。
- README / 文档站数据规模更正为实际扫描值 **3412 课 / 13450 题**；构建命令与安装包清单对齐 v3.5.0 产物。

## [3.4.0] — 2026-11-30

**先教学后答题 + 离线语音包修复**。

### 新增
- Web 与安卓端每节小课先展示教学卡（核心概念 / 规律公式 / 易错点 / 小贴士），翻完才进入第一题；教学覆盖率 38.6% → **100%**（3412/3412 课）。教学卡 emoji 改为自绘矢量图标。
- 设置页「检查更新」：查询 GitHub latest Release，命中新包后经原站/镜像测速，用系统下载器后台下载 APK（不申请安装权限）。
- 文档站新增「下载安装包」「赞助项目」页面；全站按钮与页面切换加过渡动画（尊重 `prefers-reduced-motion`）；GitHub 仓库 homepage 指向文档站。

### 修复
- 离线语音包死链：下载地址改为 GitHub 永久链接 `releases/latest/download/...`（原写死 v3.2.0 但那个 Release 从未上传资产）；用免费 EdgeTTS 生成 491 条音频（5.1 MB）并发布；镜像扩到 7 个，探测改用 Range GET 识别伪装 200 的错误页。

## [3.3.0] — 2026-11-29

**新增存储与缓存管理**，并完成 GitHub 主分支保护与仓库治理，同时做了体积与内存优化。

### 新增：清理缓存

- **安卓端**（`我的 → 设置 → 🧹 存储与缓存`）：后台线程分类统计实际占用，逐类清理 + 一键全清。
  | 项目 | 可清理 |
  | --- | --- |
  | 离线语音包 / 下载临时文件 / AI 问答缓存 / 运行日志 | ✅ |
  | **学习进度数据（进度、宝石、连胜、错题本）** | ❌ **始终保留** |
- **Web / 桌面端**（`我的 → 存储与缓存`）：显示已用存储、可用配额、离线缓存条目数与内容大小，支持「清理离线缓存」与「重置离线功能」。
- **AI 问答增加磁盘缓存**：同一道题重复提问直接命中，省流量也省免费额度。

### GitHub 仓库治理

- **main 分支保护**（消除仓库首页的「main branch isn't protected」告警）：
  - 规则集一「禁止强推与删除」——对所有人生效，含管理员。
  - 规则集二「PR 与 CI 门禁」——外部贡献必须走 PR 且通过 3 项状态检查（类型检查 + 单元测试 / 数据冒烟 / 密钥扫描）；管理员豁免以保证持续迭代。
- 新增 `.github/CODEOWNERS`：核心判定、经济数值、数据管线、iOS 镜像等高风险路径指定评审人。
- Dependabot 改为**分组升级**（补丁/次版本各自成组），并忽略需人工完整验证的主版本升级。
- CI 新增 Gradle 与 Rust `target` 缓存，显著缩短构建时间。
- PR 模板补充「性能与存储」自检项（主线程 IO、缓存上限、清理不误删进度）。

### 性能与体积

- **教材目录瘦身 73%**：`textbook-catalog.json` 不再内联 `url`（改由 `path` 推导，已验证 1886 条推导结果与原值完全一致），1.26MB → 468KB。
- **教材目录按学段拆分**：教材中心只加载当前学段（小学 227KB / 初中 128KB / 高中 111KB / 大学 3KB），切学段时按需加载；拆分文件缺失时自动回退整份 catalog。
- **安卓端响应 `onTrimMemory`**：系统内存告警时释放教材 JSON 缓存，降低低端机被 OOM 强杀的概率。
- 新增 `scripts/clean.mjs`：仓库构建产物清理（对 Rust `target/` 采用采样估算，避免逐文件遍历导致 >3 分钟卡死；实测本机可释放 1.5GB+）。
- 新增 `scripts/split-catalog.mjs`：教材目录按学段拆分。

## [3.2.0] — 2026-11-29

**安卓端彻底换掉 WebView 内核**，并新增首次启动引导、离线资源与免费 AI 配置。

### 安卓：纯原生内核（v3.0.0 → v3.2.0）

- **零 WebView / 零网页资源**：改为纯 Java + `android.widget` + `org.json`，`app/build.gradle` 依赖为空。APK 体积 **51MB → 1.4MB**。
- **148 本教材 / 3412 节课 / 13450 道题全内置**，解析（`exp`）随包分发，**离线即可看讲解**。
- **UI 与功能对齐 Web**：顶部 HUD（红心/宝石/连胜/今日 XP）+ 底部 6 标签导航（学习/排行榜/错题本/商店/我的/教材）+ 3D 厚底按钮 + 星行；红心/宝石/连胜/每日任务/联赛/宝箱/成就/SRS 复习全部实现。
- **首次启动引导（5 步）**：赞助页（微信二维码，明确标注**完全自愿、不影响功能、不设付费门槛**）→ 学段选择 → 教材版本偏好 → 离线资源 → AI 配置；任意步骤均可跳过。
- **离线资源**：解析已内置无需下载；离线语音包可选下载，**GitHub 原站 + 3 个国内镜像并发测速自动选最快**，支持**系统后台下载**与**最高 256 路并行分块下载**，多路并行解压安装。
- **免费 AI 问答**：内置 Kilo Gateway（匿名免费模型 `kilo-auto/free`，无需账号与 Key）、OpenCode Zen、自定义 OpenAI 兼容网关；**可暂不配置，保持 100% 离线可用**。配置后答题页可「✨ AI 讲解本题」。未下载离线语音时会明确提示**在线朗读同样需要联网**。
- **网络权限说明**：仅申请 `INTERNET`，且只在用户主动使用 AI / 下载离线资源时才会联网。

### 修复

- 修复启动即闪退（进度条背景误将 `ColorDrawable` 强转 `GradientDrawable`）。
- 修复布局错乱：水平容器误用垂直间距（红心/按钮/星行被挤出屏幕）、垂直卡片误用 `lpWeight`（成就名/菜单文字不可见）。
- 修复进度条永远填不满（`fill` 与 `spacer` 权重未同步）。
- 修复**错题本从不记录**（SRS 复习功能失效）、课程顺序解锁失效、自测题白送分、宝箱可重复领取、红心耗尽仍可无限答题。
- 修复弹窗挂在已 `finish()` 的 Activity 上导致的 `WindowLeaked` / `BadTokenException`。
- 修复 `Progress.resetAll()` 置空单例造成的新旧实例状态分裂。

### 性能优化

- `Progress.save()` 改为**延迟合并落盘**（300ms 静默期）+ `onPause` 强制 flush：单节课全量序列化次数由 7~12 次降到 1~2 次。
- 清除 4 处冗余落盘（被调方法内部已落盘）。
- `GradeActivity` 进度统计不再解析整年级教材 JSON（最高 673KB 主线程解析 → 0）。
- `Data` 教材缓存改为 **LRU（最多 12 本）**，避免遍历 148 本后 OOM；解析改为少一次全量拷贝；扁平课时列表加缓存；教材摘要改为 id 索引。
- `BookActivity` 学习路径改为**按单元懒加载**（单次最多创建 1600 个 View → 初始仅单元标题）。

### 构建与发版

- 修复干净 checkout 无法构建：`build:native` 自动先生成数据、`gradlew` → `./gradlew` 跨平台兼容。
- 发版 workflow 切换到**主线纯原生工程**，不再构建已弃用的 Capacitor v2 工程；iOS 补齐平台工程生成与静态站构建输入，并支持可选签名。
- Node 基础镜像 `20-slim → 26-slim`（Node 20 已 EOL，此为必要安全升级）；CI Actions 全部升级到官方最新。

### 社区

- 采纳并合入 [#19](https://github.com/tanle-mtr/ChinaStudyFree/pull/19)（@lcradio）：选择题答案判分修复，**Web / iOS / core 三端同步**并补 5 个回归测试。
- 采纳并合入 [#17](https://github.com/tanle-mtr/ChinaStudyFree/pull/17)（@gqipan）服务端请求边界安全加固。
- 新增 [CONTRIBUTORS.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/CONTRIBUTORS.md)；两位 PR 贡献者已受邀成为仓库协作者。

## [0.1.0] — 2026-10-18

首个可分发版本。在开源上游 [ChinaStudyFree](https://github.com/caiyanqi/ChinaStudyFree)（小学公益 AI 学习平台）基础上改造为**四端统一 + 四学段**版本。

### 新增
- **四端统一架构**：单一 Next.js 静态导出源码 → Web / Tauri 桌面 / Capacitor 安卓+iOS / Docker，共用 `apps/server` AI 后端。
- **学段框架**：小学（1-6）/ 初中（7-9）/ 高中（10-12）/ 大学（13，按学科课程组织）。
- **12 个学科**：数学 / 语文 / 英语 / 科学 / 道德与法治 / 物理 / 化学 / 生物 / 历史 / 地理 / 思想政治 / 信息技术。
- **多出版社教材体系**：`publishers.ts` 出版社注册表 + publisher-aware bookId，20 本多版本互动课程，教材中心可按版本筛选。
- **教材中心**：接入 [TapXWorld/ChinaTextbook](https://github.com/TapXWorld/ChinaTextbook) 真实目录（1886 本）。
- **互动课程数据生成**：`scripts/gen-*-content.mjs`（含概念题人工编写 + 计算题程序生成，答案由程序保证正确）。
- **桌面系统托盘**：左键唤出 / 关闭最小化到托盘 / 退出回收 AI 子进程 / 子进程静默启动（无黑窗）。
- **TTS 只用项目自己的音源**：预生成 opus + 项目 TTS API（DashScope / 免费 EdgeTTS），移除浏览器 `speechSynthesis`。
- **离线优先**：音视频 / 课本页 / 故事图随包分发；离线部署包 `scripts/package-offline.sh`。
- **双端黄金向量测试**：`packages/core/spec/golden-vectors.json` 为 Web（vitest）与 iOS（XCTest）共享的单一事实源。

### 工程化 / 质量
- `ci.yml`：PR / main 常驻质量门禁（core 测试 + 全 workspace 类型检查 + Web Lint + 数据生成冒烟 + 密钥扫描）。
- `dependabot.yml`：每周自动升级 npm / GitHub Actions / Docker 基础镜像。
- ESLint / Prettier 配置；CONTRIBUTING / SECURITY / CODE_OF_CONDUCT / CHANGELOG / Issue·PR 模板。
- 前端 React 错误边界；服务端结构化日志与安全响应头（X-Content-Type-Options / X-Frame-Options / Referrer-Policy / Permissions-Policy）。

### 修复
- 安卓 WebView 白屏（原生端不注册 Service Worker + 启动清 legacy）。
- 历史阅读进度双端失配（统一 `reading:{kind}:{rawId}` 规范 key 空间）。
- 备份导入「导出→导入」可重复领宝石 / 补心（claimedQuests / lastReviewHeartDate / 今日 XP 从 xpHistory 复原）。

> 数据规模（本版，历史值）：148 本教材 / 2820 节课程 / 7946 道题。当前实际规模见文件顶部 3.5.0 条目或 README。

[0.1.0]: https://github.com/tanle-mtr/ChinaStudyFree/releases/tag/v0.1.0
