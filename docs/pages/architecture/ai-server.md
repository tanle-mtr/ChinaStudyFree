---
title: AI 后端
---

`apps/server` 是四端共用的 Express 服务，提供出题 / 讲解 / 故事生成 / TTS / 配图接口，并托管静态站 `out/`。

## 接口

| 路径 | 用途 |
| --- | --- |
| `/api/health` | 健康检查，报告当前 TTS 后端 |
| `/api/ai/quiz` | 出题 |
| `/api/ai/explain` | 讲解 |
| `/api/ai/story` | 故事生成 |
| `/api/ai/tts` | 语音合成 |

## 语音三级音源

互动语音（题干朗读、选项朗读、讲解、知识卡、课文、故事、鼓励语）走三级音源，**全部由本项目源码产出**，不使用操作系统 / 浏览器的系统语音：

| 级别 | 来源 | 条件 | 特点 |
| --- | --- | --- | --- |
| 1 | 预生成音频 `/audio/<hash[0:2]>/<sha1>.opus` | 跑过 `npm run tts:audio` | 离线、音色最好、零延迟 |
| 2 | 在线合成 `/api/ai/tts`（DashScope CosyVoice） | 后端配了 `DASHSCOPE_API_KEY` | 实时合成，音质稳定 |
| 3 | 免费 EdgeTTS（`apps/server/src/edge-tts.ts`） | 能联网，无需任何 Key | 零配置兜底 |

入口是 `apps/web/src/lib/tts.ts` 的 `playVoice(src, text)`：有 `src` 播预生成音频（404 时自动降级），没有 `src` 就用 `text` 走项目 TTS API。三级都不可用时静默，不影响学习流程。

::: tip
点朗读没声音时先看 `/api/health` 的 `ttsBackend` 字段：`dashscope`（配了 Key）· `edge`（免费兜底生效）· `none`（已禁用）。离线 / 内网部署设 `EDGE_TTS_ENABLED=false` 即可关闭兜底。
:::

## 环境变量

见 [快速开始](../guide/getting-started) 的变量表。密钥仅通过 `apps/server/.env`（已被 `.gitignore` 忽略）或部署环境变量提供；仓库内只有 `.env.example`。

未配置 Key 时相关接口返回 `501` + 错误码，前端优雅降级。

## 自包含单文件

`npm run build:server` 用 esbuild 产出 `apps/server/dist/index.js`：

- 只有 `node:` 导入，express / dotenv 已内联
- 零 `node_modules` 运行时依赖
- 必须伴随一个 `package.json`（`"type": "module"`）

这也使桌面端可以把 Node + 服务端 + 静态站打成一个便携包。

## 安全边界

服务端请求边界已加固：请求体收紧、参数类型 / 长度校验、TTS 并发限制、内部错误详情不外泄。详见 [SECURITY.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/SECURITY.md)。
