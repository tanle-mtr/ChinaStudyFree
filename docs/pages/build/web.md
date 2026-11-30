---
title: Web 静态站
---

## 构建

```bash
npm run build:data   # output/ → public/data（前置步骤）
npm run build:web
```

产物在 `apps/web/out/`，可直接托管到任意静态服务器。

## 构建流程

1. `build:data` 把 `output/` 的 outlines / quizzes 转换成 `apps/web/public/data/`，注入学段与音频路径
2. `next build` 执行静态导出（所有路由预渲染）
3. `scripts/fix-android-asset-paths.cjs` 处理动态段路径
4. `scripts/clean-rsc-payloads.mjs` 清理 RSC payload 副本

::: tip
第 4 步会删除构建产生的大量 `.txt`（RSC flight payload 副本，约 144MB）。本项目全部使用硬跳转，HTML 不引用这些文件，清理后静态产物从 243MB 降到约 99MB。脚本会先抽样检查 HTML 是否引用 `.txt`，有引用则跳过并警告。
:::

## 嵌套动态路由扁平化

静态导出下嵌套动态路由（如 `/book/[book]/[lesson]`）会报错，因此路由采用复合 key 扁平化（`book__lesson` 等）。新增路由时遵循同样模式。

## 导航约束

静态导出 + 原生 WebView 下，`next/link` 与 `router.push` 偶发 404：

- 组件内 → `window.location.assign`
- 服务端组件 → `<a href>`

**新增导航一律硬跳转**，禁止引入 `<Link>` / `router.push`。

## 本地预览

```bash
npm run dev:web    # http://localhost:3000
```

## 托管

`apps/web/out/` 是无服务端依赖的纯静态站。Deep link（如 `/textbooks/`）需要托管方配置回退到对应 HTML —— 各页面均预渲染为 `index.html`，启用 clean URLs 即可。
