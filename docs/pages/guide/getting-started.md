---
title: 快速开始
---

## 环境要求

Node.js 22（与 CI 一致）、npm 9+。

## 拉取与安装

```bash
git clone https://github.com/tanle-mtr/ChinaStudyFree.git
cd ChinaStudyFree
npm install
```

## 生成前端数据

```bash
# output/ → public/data，注入学段 / 音频路径
npm run build:data

# 抓取教材目录（ChinaTextbook → public/data/textbook-catalog.json）
npm run sync:textbooks
```

::: warning
`npm run build:data` 是类型检查、Lint 与 Web 构建的前置步骤 —— CI 会先跑它。跳过后页面会因缺少数据而空白。
:::

## 启动前端

```bash
npm run dev:web
```

访问 <http://localhost:3000>。

## 启动 AI 后端（可选）

AI 能力需要配置 Key 才有真实生成效果：

```bash
cp .env.example apps/server/.env
# 在 apps/server/.env 中填入 LLM_API_KEY / DASHSCOPE_API_KEY / GEMINI_API_KEY
npm run dev:server
```

后端监听 <http://localhost:8787>。未配置 Key 时相关接口返回 `501` + 错误码（`LLM_NOT_CONFIGURED` / `TTS_NOT_CONFIGURED` / `IMAGE_NOT_CONFIGURED`），前端优雅降级，本地学习不受影响。

前端通过 `apps/web/src/lib/ai.ts` 自动判断运行环境：

- Tauri 内 → `http://localhost:8787`
- 浏览器 → `process.env.NEXT_PUBLIC_AI_BASE`（空则隐藏 AI 能力，仅本地学习）

在线 AI 实验室位于 `/ai`（quiz 生成 + TTS 试听）。

## 环境变量速查

| 变量 | 作用 | 缺省 |
| --- | --- | --- |
| `LLM_BASE_URL` | OpenAI 兼容 LLM 地址 | — |
| `LLM_API_KEY` | LLM Key（出题 / 讲解 / 故事） | — |
| `DASHSCOPE_API_KEY` | 阿里云 TTS（语音合成，付费 Key） | — |
| `EDGE_TTS_ENABLED` | 免费 EdgeTTS 兜底开关（零 Key，需联网） | `true` |
| `GEMINI_API_KEY` | Google Gemini（课本配图） | — |
| `PORT` | 服务端口 | 8787 |
| `STATIC_DIR` | 托管的静态目录（指到 `apps/web/out`） | 自动探测 |
