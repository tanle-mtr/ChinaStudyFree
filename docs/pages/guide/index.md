---
title: 项目简介
---

聪聪学堂（ChinaStudyFree）是把开源公益项目 [ChinaStudyFree](https://github.com/caiyanqi/ChinaStudyFree) 改造为**四端统一**的版本，并扩展支持初中 / 高中 / 大学学段的工程。

项目完全免费、无广告、无内购，以 MIT 许可证开源。

## 核心设计

- **单一 Web 源码**（Next.js 静态导出）作为所有端的基础
- **桌面端** = Tauri 封装，内嵌 Node AI 服务
- **安卓 / iOS** = Capacitor 封装，共用同一套 Web
- **Docker** = 静态 `out/` + Express AI 后端，一键起服务
- **统一在线 AI 后端**（`apps/server`）：出题 / 讲解 / 故事生成 + 语音合成 + 课本配图

## 学段覆盖

| 学段 | 年级 | 说明 |
| --- | --- | --- |
| 小学 | 1-6 | 语文 / 数学 / 英语 / 科学 / 道德与法治 |
| 初中 | 7-9 | 语文 / 数学 / 英语 / 物理 / 化学 / 生物 / 历史 / 地理 / 道德与法治 |
| 高中 | 10-12 | 语文 / 数学 / 英语 / 物理 / 化学 / 生物 / 历史 / 地理 / 思想政治（必修 + 选择性必修） |
| 大学 | 13 | 按学科 / 课程组织：高等数学 / 线性代数 / 程序设计基础 / 大学英语 / 大学物理 |

共 12 个学科：数学 / 语文 / 英语 / 科学 / 道德与法治 / 物理 / 化学 / 生物 / 历史 / 地理 / 思想政治 / 信息技术。

## 教材中心

`/textbooks` 浏览 [TapXWorld/ChinaTextbook](https://github.com/TapXWorld/ChinaTextbook) 开源教材库的真实课本目录，共 **1886 本**，按 学段 → 出版社版本 → 学科 → 年级/册 分组，点开即跳转 GitHub 查看 PDF。

中国教材「一纲多本」，出版社被建成一等概念：单一事实源 `packages/core/src/publishers.ts` 登记 13 个出版社。默认出版社的 bookId 不加前缀，非默认出版社插入 ASCII 短标识（如 `english-g3up` 与 `english-hujiao-g3up`）。

::: tip
学段只选一次：首次进入先选学段，非大学学段再选年级，大学直接进入年级页。之后通过「切换学段」入口显式更改。
:::

## 下一步

- [快速开始](./getting-started) — 从 clone 到跑起前端与 AI 后端
- [本地开发](./local-development) — 内容生成、题库校验与覆盖率报告
