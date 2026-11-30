---
title: 代码规约
---

以下规约来自踩过的坑，违反会导致**静默的双端失配或真机白屏**。

## 1. 双端黄金向量一致性（最重要）

`packages/core/src/{league,quests,reading,week,srs,backup,economy,chestLogic,grade}.ts` 是确定性经济 / 算法的**单一事实源**。

iOS `upstream/apps/mobile/ChinaTextbookStudy/Domain/*.swift` 必须**逐字镜像**：

- 名池同序、常量同值、取模偏移同值、算法同构
- 任何数值改动必须同步到 `packages/core/spec/golden-vectors.json`
- 两端都必须有测试：core 有 vitest，iOS 有 `GoldenVectorTests.swift`（读取同一份 JSON）

## 2. 静态导出下的导航（规则 #18）

原生端（Tauri / Capacitor WebView）下，`next/link` 与 `router.push` 偶发 404：

- 组件内用 `window.location.assign`
- 服务端组件用 `<a href>` 做硬跳转

**新增导航一律硬跳转**，禁止引入 `<Link>` / `router.push`。

## 3. bookId 禁非 ASCII

中文 bookId 进 URL / 文件路径会导致静态导出时路由拿到未解码的 `%E7%...` 而 ENOENT。

- 大学课程用 `COLLEGE_SLUGS` 映射英文 slug
- 非默认出版社插 ASCII 短标识

## 4. 题目三定律

`scripts/validate-quizzes.mjs` 固化，CI 会跑：

1. choice 的 `answer` 必须严格等于某 `option`
2. `options` 不得重复
3. true_false 的 `answer` 只能是「对 / 错」

写生成器后务必先 `node --check` 再 `npm run validate:quizzes`。

## 5. 上游题库 id 可重复

同一段内 `unit_test` / `exam` 两段 id 各自从 1 编号。按 id 改题必须用 `filter` 出全部再按内容识别，**绝不能用 `find`**（会静默漏改第二条）。

## 6. 生成器是「增量 + 覆盖写」

**禁止通配删除 `output/`**，会丢小学原始题库副本。

## 7. 风格

- TS 使用 strict
- 前端用 Prettier（`.prettierrc.json`）+ ESLint
- 提交前保证 `npm run type-check` 与 lint 干净

```bash
npm run type-check
npm run lint --workspace=china-study-free
```
