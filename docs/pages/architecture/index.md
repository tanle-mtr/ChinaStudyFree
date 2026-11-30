---
title: 架构总览
---

```text
                ┌─────────────────────────────────────────────┐
                │            Web (Next.js, output:export)      │
                │   apps/web  →  apps/web/out  (纯静态 HTML/JS)  │
                └───────────────┬───────────────┬───────────────┘
                                │               │
           桌面端 Tauri         │        安卓/iOS Capacitor        Docker
        apps/desktop           │        apps/mobile              docker/
   (内嵌 Node AI 服务)         │     (WebView 加载 out/)     (out/ + server)
        localhost:8787 ─────────┘
                                │
                        apps/server (Express)
                   /api/ai/quiz|explain|story|tts  + 托管静态 out/
```

## 三条设计原则

**单一事实源** —— 所有端共用 `apps/web` 的静态产物 `out/`，无需为各端维护多份前端代码。

**AI 后端共用** —— Tauri 桌面端在本地 spawn 一个 Node 服务监听 `127.0.0.1:8787`；Web / Docker / Capacitor 在线端连同一个服务端（由 `NEXT_PUBLIC_AI_BASE` / `AI_BASE` 决定地址）。

**离线优先** —— 资源（音频 / 课本页 / 故事图）打包进 `out/`，无网也能学；AI 生成类能力按需联网。

## 目录速览

| 路径 | 职责 |
| --- | --- |
| `apps/web` | Next.js 前端（静态导出），单一源码，四端共用 |
| `apps/server` | Express AI 后端（LLM / TTS / 配图），四端共用，自包含单文件部署 |
| `apps/desktop` | Tauri v2 桌面封装（内嵌 Node AI 服务） |
| `apps/mobile` | Capacitor 6 安卓 / iOS 封装 |
| `packages/core` | 跨端纯 TS 核心：判分 / 经济 / 学段 / 阅读 / SRS / 联赛 / 备份 |
| `scripts` | 数据生成 / 教材目录抓取 / 离线包 / 图标生成 |
| `output` | 上游生成的 outlines / quizzes（原始数据） |
| `docker` | Dockerfile + docker-compose.yml |

## 深入阅读

- [四端设计](./four-platforms) — 各端如何复用同一份静态产物
- [Monorepo 结构](./monorepo) — workspace 划分与跨包依赖
- [AI 后端](./ai-server) — 接口、音源三级降级与静态托管
