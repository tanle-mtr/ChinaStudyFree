---
title: English Overview
pageTitle: false
aside: false
comment: false
---

# ChinaStudyFree · English Overview

**ChinaStudyFree (聪聪学堂)** is a free, open-source (MIT) AI learning platform for K-12 through university learners.

> **Language note:** Full documentation is currently maintained in Simplified Chinese. Use `Ctrl + K` to search Chinese keywords (for example `离线语音`, `错题本`, `同步`, `SRS`), or open the original bilingual README on GitHub.

## Key Highlights

- **Four platforms, one codebase**: Web, Windows (Tauri), Android (native / Capacitor), and iOS (Capacitor).
- **Four school stages**: Elementary, junior high, senior high, and university — textbooks and micro-lessons built in.
- **Teach before quiz**: Every lesson presents four teaching cards (What it is, Key takeaways, Common pitfalls, Tips) before unlocking practice, backed by a Box 1–3 Leitner SRS mistake notebook.
- **Offline-first audio**: Pre-generated 491-segment voice pack installed in local storage, with EdgeTTS and online fallbacks — never forcing robotic system voices.
- **Deterministic gamification**: XP, hearts, gems, streaks, shields, leagues, and achievements share a single `packages/core` algorithm verified by cross-platform golden vectors.
- **Privacy-first cloud sync & class reports**: Optional GitHub OAuth or sync-code (SHA-256 hash) backup with `expectedUpdatedAt` optimistic locking (409 protection). Teachers only see aggregated class stats — never raw personal data.

## Documentation Map (Chinese)

| Section | Start Reading | What's Inside |
| --- | --- | --- |
| 指南 · Guide | [项目简介与快速开始](/guide/) | Quick start, local dev, FAQ, privacy, performance, changelog |
| 功能 · Features | [教学设计与学习闭环](/features/teaching-philosophy) | Teaching loop, offline audio, cloud sync, class reports, gamification |
| 架构 · Architecture | [四端设计](/architecture/four-platforms) | Four-platform design, monorepo, AI server, Cloudflare D1 API |
| 构建 · Build | [Web 静态站](/build/web) | Web build, Tauri desktop, Android/iOS packaging, Docker, release CI |
| 下载 · Download | [安装包与校验](/download/) | Android APK, offline voice pack zip, Windows installers, SHA256 |
| 贡献 · Contributing | [如何参与](/contributing/) | Code style, PR checks, golden-vector tests |

## Links

- **GitHub Repository**: [tanle-mtr/ChinaStudyFree](https://github.com/tanle-mtr/ChinaStudyFree)
- **Installers & Releases**: [GitHub Releases (APK / Windows / offline audio)](https://github.com/tanle-mtr/ChinaStudyFree/releases/latest) · [Download guide](/download/)
- **Run Web locally**: `git clone https://github.com/tanle-mtr/ChinaStudyFree.git` → `npm install` → `npm run dev:web` at `http://localhost:3000` ([Quick Start](/guide/getting-started))
- **Interactive Showcase Home**: [Back to the interactive homepage →](/)

::: tip Contribute translations
Want to help translate the docs into English? Open a PR under `docs/pages/` on GitHub — see [How to Contribute](/contributing/).
:::
