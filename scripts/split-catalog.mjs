#!/usr/bin/env node
/**
 * 把 textbook-catalog.json 按学段拆分成 catalog/<stage>.json。
 *
 * 背景：完整 catalog 有 1886 条记录（~470KB）。教材中心一次只看一个学段，
 * 拆开后每次只需下载当前学段（小学约 1/4 体积），切学段时按需拉取。
 *
 * 用法：node scripts/split-catalog.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "apps", "web", "public", "data", "textbook-catalog.json");
const OUT_DIR = join(ROOT, "apps", "web", "public", "data", "catalog");

if (!existsSync(SRC)) {
  console.error(`❌ 找不到源文件：${SRC}`);
  console.error("   请先运行 npm run sync:textbooks 生成 catalog。");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(SRC, "utf8"));
const entries = raw.entries ?? [];

mkdirSync(OUT_DIR, { recursive: true });

/** 学段 → 条目分组 */
const groups = new Map();
for (const e of entries) {
  const stage = e.stage || "other";
  if (!groups.has(stage)) groups.set(stage, []);
  groups.get(stage).push(e);
}

console.log(`📦 拆分 catalog（${entries.length} 条）→ ${groups.size} 个学段文件\n`);

let totalBefore = statSync(SRC).size;
let totalAfter = 0;

for (const [stage, list] of groups) {
  const out = {
    generatedAt: raw.generatedAt,
    source: raw.source,
    note: raw.note,
    count: list.length,
    entries: list,
  };
  const file = join(OUT_DIR, `${stage}.json`);
  const text = JSON.stringify(out);
  writeFileSync(file, text, "utf8");
  totalAfter += Buffer.byteLength(text);
  console.log(
    `  ${stage.padEnd(12)} ${String(list.length).padStart(5)} 条  ${(Buffer.byteLength(text) / 1024).toFixed(1).padStart(8)} KB`,
  );
}

console.log(
  `\n✅ 完成：${(totalBefore / 1024).toFixed(1)} KB → ${(totalAfter / 1024).toFixed(1)} KB（每次只加载一个学段）`,
);
