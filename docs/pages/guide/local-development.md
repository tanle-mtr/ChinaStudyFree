---
title: 本地开发
---

## 内容生成

```bash
npm run gen:content
```

该命令串行执行三个生成器：

| 脚本 | 职责 |
| --- | --- |
| `scripts/gen-stage-content.mjs` | 默认版本（40 本） |
| `scripts/gen-version-content.mjs` | 多版本（10 本 → 20 本） |
| `scripts/gen-coverage-content.mjs` | 覆盖缺口（54 本） |

也可单独运行：

```bash
npm run gen:version    # 只跑多版本生成器
npm run gen:coverage   # 只跑覆盖缺口生成器
```

::: warning
生成器采用**增量 + 覆盖写**策略。**禁止通配删除 `output/`** —— 会丢掉小学原始题库副本。
:::

## 题库校验

```bash
npm run validate:quizzes
```

校验源题库约 1.57 万道题目的「三定律」（`output/{subject}/quizzes/` 的 594 个文件，`scripts/validate-quizzes.mjs` 固化，CI 会跑）。这是**源题库口径**；App 内实际交付 13450 道（另有追加的 exam 课），两者统计范围不同：

1. choice 的 `answer` 必须严格等于某个 `option`
2. `options` 不得重复
3. true_false 的 `answer` 只能是「对 / 错」

写生成器后务必先 `node --check` 再跑校验。

::: tip
上游题库的 `unit_test` / `exam` 两段 id 各自从 1 编号，会重复。按 id 改题必须用 `filter` 出全部再按内容识别，**绝不能用 `find`**（会静默漏改第二条）。
:::

## 覆盖率报告

```bash
npm run coverage
```

输出教材覆盖矩阵：学段 × 年级 × 学科 + 出版社明细。

## 常用检查

```bash
npm run type-check              # 全 workspace 类型检查
npm run lint --workspace=china-study-free   # Web Lint
npm run test --workspace=@cstf/core         # 核心 197 项单元测试
```

## 预览 TTS 音频（可选）

```bash
npm run tts:audio:dry
DASHSCOPE_API_KEY=sk-xxx npm run tts:audio -- --limit 50
npm run build:data
```

音频生成脚本 `scripts/tts/generate-audio.mjs` 的 sha1 哈希规则与 `build-data.ts` 逐位一致，保证路径对得上。

## 仓库清理

```bash
npm run clean:dry   # 先看会删什么
npm run clean       # 清理构建产物
npm run clean:all   # 连同 node_modules 一起清（之后需重新 npm ci）
```
