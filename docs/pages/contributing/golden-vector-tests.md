---
title: 黄金向量测试
---

`packages/core/spec/golden-vectors.json` 是 Web 与 iOS 双端**共享的确定性测试向量**，用于守住经济 / 算法的一致性。

## 为什么需要

`packages/core` 里的算法（联赛积分、每日任务、阅读 XP、周目标、SRS 复习、备份合并、经济结算、宝箱逻辑、判分）都是确定性的。iOS 端用 Swift 逐字镜像实现 —— 任何一端的常量、取模偏移或算法顺序变了，都会造成**静默失配**：用户看到的数据不一致，但测试不一定能发现。

黄金向量就是把输入 / 输出固定成一份 JSON，两端同时断言。

## 覆盖范围

共享的 9 个核心模块：

| 模块 | 文件 |
| --- | --- |
| 联赛 | `league.ts` |
| 每日任务 | `quests.ts` |
| 阅读 | `reading.ts` |
| 周目标 | `week.ts` |
| SRS 错题本 | `srs.ts` |
| 备份合并 | `backup.ts` |
| 经济 | `economy.ts` |
| 宝箱逻辑 | `chestLogic.ts` |
| 判分 | `grade.ts` |

## 必须遵守

::: warning
`GoldenVectorTests.swift` 必须断言**全部**向量组 —— 漏一组就等于静默失配。
:::

1. 任何数值改动必须同步 `packages/core/spec/golden-vectors.json`
2. iOS 镜像实现的常量、名池顺序、取模偏移、算法结构必须同构
3. 改完核心算法后，两端测试必须都过：

```bash
# Web / core
npm run test --workspace=@cstf/core

# iOS（macOS + Xcode）
# 运行 GoldenVectorTests.swift
```

## 相关规约

其他必须守住的规则见 [代码规约](./code-style)，包括静态导出导航、bookId 禁非 ASCII、题目三定律、上游 id 可重复与增量覆盖写。

## 参与贡献

从 `main` 切分支，PR 描述里说明 golden-vectors.json 的同步与双端测试结论。详见 [CONTRIBUTING.md](https://github.com/tanle-mtr/ChinaStudyFree/blob/main/CONTRIBUTING.md)。
