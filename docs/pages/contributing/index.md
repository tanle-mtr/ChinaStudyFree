---
title: 如何参与
---

感谢你愿意为「聪聪学堂 / ChinaStudyFree」这个**免费、公益、无广告**的儿童学习项目出力。

## 参与方式

1. 提交 Issue 描述问题或建议（带上机型、系统版本、复现步骤）
2. 从 Issue 认领任务，Fork 后开分支开发
3. 提交 Pull Request，PR 描述里勾选自检项（type-check / lint / 单测 / 本地验证）
4. 参与代码评审 —— 任何人都可以评论、提出修改建议

我们不设任何门槛，也不要求任何赞助。🌱

## PR 流程

- 从 `main` 切出功能分支（`feat/...`、`fix/...`）
- 提交信息中文即可，说明「为什么改」而非「改了什么」
- PR 必须通过 CI：`ci.yml` 包含核心单元测试 + 全 workspace 类型检查 + Web Lint + 数据生成冒烟 + 密钥扫描
- 涉及核心算法 / 经济数值的改动，必须在 PR 描述里说明 `golden-vectors.json` 的同步与双端测试结论
- 发版走 `build-installers.yml`（推送 `v*` tag 或手动 `workflow_dispatch`）

## 仓库原始文档

- [CONTRIBUTING.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/CONTRIBUTING.md) — 开发环境、代码规约、PR 要求
- [CONTRIBUTORS.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/CONTRIBUTORS.md) — 社区贡献者与内容致谢
- [SECURITY.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/SECURITY.md) — 漏洞报告渠道与儿童隐私政策

::: warning
安全 / 隐私问题请走 SECURITY.md 的私有渠道，**不要公开提 Issue**。
:::

## 深入阅读

- [代码规约](./code-style) — 必须守住的规则
- [黄金向量测试](./golden-vector-tests) — 跨端一致性保障
