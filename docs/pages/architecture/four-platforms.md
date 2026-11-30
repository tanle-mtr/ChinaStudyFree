---
title: 四端设计
---

四端共用 `apps/web/out/` 这一份静态产物，不再为各端维护独立前端代码。

## Web

Next.js 静态导出（`output: 'export'`）。构建产物 `apps/web/out/` 可直接托管到任意静态服务器。

::: warning
静态导出下 `next/link` 与 `router.push` 在原生 WebView 中偶发 404。组件内用 `window.location.assign`、服务端组件用 `<a href>` 做**硬跳转**。新增导航一律硬跳转，禁止引入 `<Link>` / `router.push`。
:::

## 桌面端（Tauri v2）

`apps/desktop`，内嵌 Node AI 服务。

- 启动后常驻系统托盘：左键单击唤出主窗口；右键菜单含显示主界面 / 浏览器打开 / 日志 / 退出
- 点窗口「×」= 最小化到托盘，后台继续运行；真正退出走托盘菜单
- 任何退出路径都会回收内嵌 Node AI 子进程，不留僵尸端口
- 拉起服务前先探活 `127.0.0.1:8787/api/health`，端口被孤儿进程占用则直接复用，避免 `EADDRINUSE`
- 日志位置：`%LOCALAPPDATA%\ChinaStudyFree\logs\ai-server.log`
- 子进程全部走 `quiet_command()`（Windows `CREATE_NO_WINDOW`），不弹 node.exe 黑窗

## 移动端（Capacitor 6）

`apps/mobile`，安卓 / iOS 共用 WebView 加载 `out/`。

::: tip
仓库内另有 `apps/native-android/` —— 纯原生 Java 安卓实现（零 WebView、零第三方依赖），是安卓端的交付形态。Capacitor 主要用于 iOS。
:::

## Docker

`docker/Dockerfile` + `docker/docker-compose.yml`，镜像内串联 `build:data → build:web → build:server`，容器 `:8787` 同时提供站点与 AI 接口。

未配置 Key 时 AI 接口返回 501 优雅降级，不影响课程学习。

## 静态托管路径解析

`apps/server` 的 `STATIC_DIR` 未显式设置时按以下顺序自动探测（取第一个存在的）：

1. 环境变量
2. **本文件所在目录**的 `../../web/out`
3. `cwd/web/out`
4. `cwd/../web/out`
5. `cwd/apps/web/out`

以文件位置为主锚点、`cwd` 仅作兜底，可避免双击 bat / Docker `-w` / 系统服务等场景下静态站 404。
