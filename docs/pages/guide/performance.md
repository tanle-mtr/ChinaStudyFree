---
title: 性能与存储
---

## 设计目标

四端都遵循同一条铁律：**学习功能 100% 离线可用，主线程绝不做重活**。教材、题目、教学卡内置在本地；只有 AI 讲解、云同步、检查更新需要网络。

## Web / 桌面端

### 首屏

- Next.js 静态导出（`output: "export"`），首屏 HTML 约 26 KB。
- zustand persist 设置 `skipHydration: true`：首帧与服务端预渲染严格一致，挂载后再由 `StoreHydrator` 回填存档，避免 hydration mismatch 导致的整页重渲染。
- Service Worker 在 `install` 时读取构建期生成的 `sw-precache.json`，预缓存首页引用的 JS / CSS / 字体。二次访问与离线启动无需再逐个请求十几个 chunk。
- 构建后清理 RSC payload（约 20950 个 `.txt` / 144 MB），产物从 243 MB 降到约 99 MB。

### 数据加载

- `textbook-catalog.json`（约 480 KB）按学段拆成 `catalog/{stage}.json` 懒加载，缺失时自动回退整份。
- 教材 JSON 与音频走 `stale-while-revalidate`：缓存秒回，后台刷新。
- 缓存分类见「存储与缓存」卡片：离线语音包 / 教材与课程缓存 / 界面静态缓存 / 其它过期缓存可单独清理，学习进度始终保留。

### 自动同步

进度/积分任一变动防抖 2 秒后上传；身份切换（GitHub 登录/退出）时重置云端 `updatedAt`，避免拿旧时间戳触发乐观锁冲突。离线失败静默降级，不阻塞学习。

## 安卓原生端

零第三方依赖（Java + `android.widget` + `org.json`），APK 约 1.7 MB，仅申请 `INTERNET` 权限。

### 内存管理

- 教材 JSON 解析后的对象树内存占用约为原文的 10–20 倍，所以 `Data.java` 用 **LRU 只保留最近 12 本**教材。
- 扁平课时列表缓存 `FLAT_CACHE` 同样限制 12 本——148 本全展开会累积数十 MB。
- `onTrimMemory` 时主动清空所有缓存（数据可随时从 assets 重新解析）。

### 线程模型

- **主线程绝不解析大 JSON**：125 KB 教材在主线程解析曾导致 35 秒白屏，现一律后台线程。
- `Progress.save()` 用 `saveMerged()` 延迟 300 ms 合并，页面 `onPause` 时 `flush()` 强制落盘。
- 云端存档的 envelope 序列化（含 `xpHistory` 等大对象）在单线程后台池执行，回调回主线程。
- 自动同步有 5 秒节流：比较 `envelope.data` 指纹判断进度是否真的变了（不含每次都变的 `exportedAt`），内容变了仍立即上传。

## iOS 端

Capacitor 6 封装 `apps/web/out`，与 Web 同源，上述 Web 优化自动继承。原生层通过 `webDir` 指向同一份静态产物，避免双份维护。

## 桌面端（Tauri）

Tauri 内嵌 `apps/web/out` + 自包含 Node AI 服务（单文件 `dist/index.js`，仅 `node:` 导入、零 node_modules）。托盘「×」是隐藏而非退出，避免反复启动 AI 服务造成端口冲突。

## 存储分类对照

| 分类 | Web / 桌面 / iOS | 安卓原生 |
| --- | --- | --- |
| 离线语音包 | Service Worker `/audio/` 缓存 | 应用私有目录 |
| 教材 / 课程缓存 | Service Worker `/data/` 缓存 | assets 内置 + LRU 内存缓存 |
| AI 问答缓存 | 内存态 | 应用私有目录（SHA-256 键） |
| 运行日志 | 无 | 应用私有目录 |
| 学习进度 | `localStorage csf-progress-v1`（保留） | SharedPreferences（保留） |

清理缓存**永不触碰**学习进度、宝石、连胜和错题本。
