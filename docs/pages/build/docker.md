---
title: Docker 部署
---

`docker/Dockerfile` + `docker/docker-compose.yml` 已按多阶段重写，镜像内串联 `build:data → build:web → build:server`，并同时托管静态站与 AI 接口。

## 启动

在项目根目录执行：

```bash
docker compose -f docker/docker-compose.yml up --build
```

也可以手动构建：

```bash
docker build -f docker/Dockerfile -t china-study-free:latest .
docker run -p 8787:8787 -e OPENAI_API_KEY=sk-xxx china-study-free:latest
```

容器 `:8787` 同时提供站点与 AI 后端。

## 未配置 Key 时

AI 接口返回 501 + 错误码（`LLM_NOT_CONFIGURED` / `TTS_NOT_CONFIGURED` / `IMAGE_NOT_CONFIGURED`），前端优雅降级，课程学习不受影响。

免费 EdgeTTS 兜底只需联网、无需 Key；离线 / 内网部署设 `EDGE_TTS_ENABLED=false` 关闭。

## 静态目录解析

镜像内 `apps/server/dist/` 位于 `/app/server/dist/`，`STATIC_DIR` 自动探测第二优先级「本文件所在目录的 `../../web/out`」正好解析到 `/app/web/out`。因此无需显式设置 `STATIC_DIR`。

::: warning
早期实现只用 `cwd/../web/out`，当工作目录与预期不符（Docker `-w` / 双击 bat / 系统服务）时会解析到父级目录，导致静态站 404（仅 AI 接口可用）。现已改为以文件位置为主锚点。
:::

## 验证范围

本机（Windows）无 Docker 守护进程，未执行 `docker build`。配置已就绪，需在有 Docker 的主机上执行验证。
