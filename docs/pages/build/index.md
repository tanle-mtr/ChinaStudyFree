---
title: 构建与打包
---

四端构建命令与产物一览：

| 端 | 命令 | 产物 |
| --- | --- | --- |
| Web 静态站 | `npm run build:web` | `apps/web/out/`（可托管任意静态服务器） |
| AI 后端 | `npm run build:server` | `apps/server/dist/index.js`（自包含单文件） |
| 桌面 (Tauri) | `cd apps/desktop && npm i && npx tauri build` | NSIS `*_x64-setup.exe` + MSI → `release/windows/` |
| 桌面便携包 | `bash scripts/package-desktop.sh` | `release/desktop/`（exe + 内嵌 Node + 服务端 + 启动脚本） |
| 仅重打包安装器 | `cd apps/desktop && npx tauri bundle -b nsis,msi` | 同上（复用已编译 exe） |
| 安卓 (Capacitor) | `cd apps/mobile && npx cap sync android && cd android && ./gradlew assembleRelease bundleRelease` | 签名 APK + AAB → `release/android/` |
| iOS (Capacitor) | `npx cap add ios && npx cap sync && npx cap build ios` | IPA（需 macOS + Xcode） |
| 离线包 / Docker | `bash scripts/package-offline.sh` / `docker compose -f docker/docker-compose.yml up --build` | `offline-bundle/` / 容器 `:8787` |
| 全平台一键 | 推送 tag 或手动触发 `.github/workflows/build-installers.yml` | Windows 安装包 / 安卓 APK+AAB / iOS 未签名 IPA / Linux AppImage+deb / Docker 镜像 tar |

::: warning
安卓发布签名使用仓库内的**演示密钥**（`apps/mobile/android/keystore/` + `keystore.properties`）。正式上架请替换为你自己的私钥并妥善备份。
:::

不想自己构建？可直接到 [Releases 页面](https://github.com/tanle-mtr/ChinaStudyFree/releases)下载已构建好的安装包（附 SHA256 校验和）。注意 GitHub 会去除资产文件名中的非 ASCII 字符，故发行资产使用英文名（`ChinaStudyFree-*`），产品名称仍为「聪聪学堂」。

## 分端说明

- [Web 静态站](./web)
- [桌面端 (Tauri)](./desktop)
- [移动端 (Capacitor)](./mobile)
- [Docker 部署](./docker)
