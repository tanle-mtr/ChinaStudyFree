/**
 * 把仓库根目录 CHANGELOG.md 同步为文档站的「更新日志」页。
 *
 * 只做两件事：
 *   1. 加 docs 页头（title / sidebar 用）
 *   2. 把仓库内相对链接重写为 GitHub 绝对链接（文档站里相对链接会 404）
 *
 * 用法：node docs/scripts/sync-changelog.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const source = resolve(root, "CHANGELOG.md");
const target = resolve(here, "../pages/guide/changelog.md");

const REPO = "https://github.com/tanle-mtr/ChinaStudyFree/blob/main";

let md = readFileSync(source, "utf8");
// 去掉仓库文件的 H1（docs frontmatter 已有 title，避免双标题）
md = md.replace(/^# 变更记录 · CHANGELOG\s*\n+/, "");
// 相对链接 → GitHub 绝对链接（跳过 http/https/锚点/mailto）
md = md.replace(/\[([^\]]+)\]\((?!https?:\/\/|#|mailto:)([^)]+)\)/g, (_, text, href) => {
  const clean = href.split("#")[0].replace(/^\.\//, "");
  return `[${text}](${REPO}/${clean})`;
});

const header = `---
title: 更新日志
---

> 这里与仓库 [CHANGELOG.md](${REPO}/CHANGELOG.md) 自动同步，记录每个版本的新增、变更与修复。

`;

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, header + md, "utf8");
console.log(`已同步：${target}（${md.split("\n").length} 行）`);
