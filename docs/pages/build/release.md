---
title: 发布流程与产物
---

## 版本约定

版本号遵循语义化版本（SemVer）。各端版本独立递进：

- **安卓原生**：`app/build.gradle` 的 `versionCode`（递增整数）+ `versionName`（如 `3.7.1`）
- **Web / 桌面 / iOS**：跟随仓库 tag `vX.Y.Z`

资产文件名一律用 ASCII（GitHub 会去除非 ASCII 字符）。

## 一键构建链

```bash
# 数据 → Web → 资源路径修正 → RSC 清理 → SW 预缓存清单
npm run build:web

# 安卓原生（需要 JDK 21，默认 JDK 25 不行）
cd apps/native-android && JAVA_HOME=<jdk21> ./gradlew assembleRelease

# 桌面（Tauri v2）
cd apps/desktop && npx tauri build
```

## 各端产物

| 端 | 产物路径 | 说明 |
| --- | --- | --- |
| Web | `apps/web/out/` | 静态站，可部署到任意静态托管 |
| 安卓 | `release/android/app-release.apk` | 发布签名，约 1.7 MB |
| 桌面 | `release/windows/` | NSIS `.exe` / MSI `.msi` / 便携 `.zip` |
| Docker | 镜像 | 多阶段构建，静态站 + AI 接口同容器 |

`release/` 与 `generated-*/` 目录已 gitignore，不入库。

## 安卓发布要点

1. 升级 `versionCode` 与 `versionName` 后再构建，保证可覆盖安装。
2. 构建完做深度验证：
   - `aapt2 dump badging` 确认版本号与权限（应只有 `INTERNET`）
   - dex 字符串检查：无 `android/webkit` / Capacitor / React Native
   - `apksigner verify --print-certs` 确认发布签名有效
   - 确认数据文件齐全（148 本教材）
3. 把 APK 拷到 `release/android/app-release.apk`。

**本机 JDK**：Windows 上 JDK 21 在 `C:\Program Files\Java\jdk-21.0.5+11`，构建时必须显式设置 `JAVA_HOME`。

## 桌面发布要点

- 只改资源（server / `apps/web/out`）时用 `npx tauri bundle -b nsis,msi`（约 1 分钟）；
  改了 Rust 代码或前端产物时用 `npx tauri build`（约 16 分钟）。
- 服务端已做成**自包含单文件** `apps/server/dist/index.js`（仅 `node:` 导入、零 node_modules），
  必须伴随一个 `package.json`（`"type": "module"`）。
- 启动前先探测 `127.0.0.1:8787/api/health` 避免 `EADDRINUSE`；任何退出路径都要
  `kill_ai_server()`。托盘「×」是隐藏，真正退出只走菜单——卸载前必须托盘退出，否则 node 孤儿会锁文件。

## CI 自动发布

`.github/workflows/build-installers.yml` 在推送 `v*` tag 时把各平台资产以 ASCII 名挂到同名 Release。CI 有四项门禁：质量门禁（类型/单测/Lint）、数据生成冒烟、密钥泄漏扫描、依赖安全审计。

推 tag 前先确认本地 CI 等价检查通过：

```bash
npm run type-check
npm run validate:quizzes
cd apps/cloud && npm run typecheck
```

## Windows 打包坑

Git Bash 没有 `bsdtar`，打 zip 要用系统自带 tar：

```bash
/c/Windows/System32/tar.exe -a -c -f windows/portable.zip desktop
```

## 本机限制

无 Docker 守护进程，Windows 不能出 iOS IPA——这两端由 CI 产出。
