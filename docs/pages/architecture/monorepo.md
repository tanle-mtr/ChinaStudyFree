---
title: Monorepo 结构
---

仓库根 `package.json` 声明 `workspaces: ["apps/*", "packages/*"]`，npm 负责 workspace 依赖安装与脚本分发。

## apps

| 包 | 说明 |
| --- | --- |
| `china-study-free` (`apps/web`) | Next.js 前端，静态导出。`src/app/` 下是路由，`public/data/` 是 `build-data` 产物 |
| `china-study-free-server` (`apps/server`) | Express AI 后端。`node build.mjs` 用 esbuild 产出 `dist/index.js` 单文件，只有 `node:` 导入、零 `node_modules` 依赖 |
| `china-study-free-desktop` (`apps/desktop`) | Tauri v2 桌面封装，`src-tauri/` 内嵌 Node AI 服务 |
| `china-study-free-mobile` (`apps/mobile`) | Capacitor 6 安卓 / iOS 封装 |

## packages

| 包 | 说明 |
| --- | --- |
| `@cstf/core` (`packages/core`) | 跨端纯 TS 核心：判分 / 经济 / 学段 / 类型 / SRS / 联赛 / 阅读 / 备份。`spec/golden-vectors.json` 是 Web 与 iOS 共享的黄金向量 |

## 数据与构建产物

- `output/` —— 上游生成的 outlines / quizzes，按学科分目录
- `apps/web/public/data/` —— `build-data` 从 `output/` 转换而来（gitignore）
- `apps/web/out/` —— `build:web` 的静态导出产物
- `apps/server/dist/` —— `build:server` 的单文件产物
- `release/` —— 各端安装包（gitignore）

## 文档站的位置

`docs/` 是独立的 Valaxy 文档站，使用 pnpm 管理自己的依赖，**不在根 workspace 内**。因此：

- 根 `npm install` 不会扫描 `docs/`
- 根构建脚本与 `docs/` 完全隔离
- 文档站可独立部署到 Vercel

## 跨端单一事实源

`packages/core` 是 Web / iOS / 安卓共用算法的唯一真相。iOS 的 `upstream/apps/mobile/ChinaTextbookStudy/Domain/*.swift` 必须逐字镜像：

- 常量同值、取模偏移同值、算法同构
- 任何数值改动必须同步 `packages/core/spec/golden-vectors.json`
- 两端都必须有测试（core 的 vitest + iOS 的 `GoldenVectorTests.swift`）
