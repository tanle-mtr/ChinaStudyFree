#!/usr/bin/env node
/**
 * 仓库清理脚本：清理构建产物与缓存，释放磁盘空间。
 *
 * 用法：
 *   node scripts/clean.mjs              # 清理构建产物（安全，保留 node_modules）
 *   node scripts/clean.mjs --all        # 连同 node_modules 一起清理（需重新 npm ci）
 *   node scripts/clean.mjs --dry-run    # 只报告不删除
 *
 * 绝不会删除：源码、教材数据源（apps/web/public/data 由 npm run build:data 重新生成）、
 * Git 历史、以及 release/ 下已发布的手工产物。
 */
import { existsSync, statSync, rmSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const all = process.argv.includes("--all");

/** 目标目录：[绝对路径, 说明] */
const TARGETS = [
  ["apps/web/.next", "Next.js 构建缓存"],
  ["apps/web/out", "Web 静态导出产物（可重新 build:web 生成）"],
  ["apps/lite/dist", "Lite 静态站产物"],
  ["apps/server/dist", "服务端打包产物"],
  ["packages/core/dist", "core 包编译产物"],
  ["apps/native-android/app/build", "安卓构建产物（体积最大）"],
  ["apps/native-android/.gradle", "Gradle 缓存"],
  ["apps/native-android/build", "Gradle 根构建产物"],
  ["apps/desktop/src-tauri/target", "Rust/Tauri 编译产物（数十 GB）"],
  ["apps/mobile/android/app/build", "Capacitor 安卓产物"],
  ["apps/mobile/ios/App/build", "Capacitor iOS 产物"],
  ["output", "教材数据中间产物（可重新 build:data 生成）"],
  ["coverage", "覆盖率报告"],
];

/** node_modules（仅 --all 时清理） */
const NODE_MODULES = [
  ["node_modules", "根依赖"],
  ["apps/web/node_modules", "Web 依赖"],
  ["apps/server/node_modules", "Server 依赖"],
  ["packages/core/node_modules", "core 依赖"],
];

/**
 * 快速统计目录大小。
 * Rust 的 target/ 可能有几十万个文件，逐个 stat 会非常慢（实测 > 3 分钟），
 * 因此对超大目录改用「抽样估算」：按前 N 个文件的外推估算，误差仅用于展示。
 */
function fastSize(dir, sampleLimit = 20000) {
  let files = 0;
  let bytes = 0;
  let truncated = false;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try {
      entries = readdirSync(cur, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const p = join(cur, e.name);
      if (e.isDirectory()) {
        stack.push(p);
      } else if (e.isFile()) {
        try {
          bytes += statSync(p).size;
          files++;
          if (files >= sampleLimit) {
            truncated = true;
            break;
          }
        } catch {
          /* 忽略 */
        }
      }
    }
    if (truncated) break;
  }
  return { bytes, files, truncated };
}

function human(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function processTargets(list, title) {
  console.log(`\n── ${title} ──`);
  let freed = 0;
  let found = 0;
  for (const [rel, desc] of list) {
    const abs = join(ROOT, rel);
    if (!existsSync(abs)) continue;
    found++;
    const est = fastSize(abs);
    // 删除极快，不必再遍历；估算值用于展示与汇总
    const shown = est.truncated ? `${human(est.bytes)}+` : human(est.bytes);
    console.log(`  ${dryRun ? "[将删除]" : "[删除]  "} ${rel.padEnd(42)} ${shown.padStart(11)}  ${desc}`);
    freed += est.bytes;
    if (!dryRun) {
      try {
        rmSync(abs, { recursive: true, force: true });
      } catch (err) {
        console.error(`  ! 删除失败 ${rel}: ${err.message}`);
        freed -= est.bytes;
      }
    }
  }
  if (!found) console.log("  （无）");
  console.log(`  小计：${human(freed)}${dryRun ? "（估算）" : ""}`);
  return freed;
}

console.log("🧹 聪聪学堂 · 仓库清理" + (dryRun ? "（试运行，不实际删除）" : ""));
const t1 = processTargets(TARGETS, "构建产物与缓存");
let t2 = 0;
if (all) t2 = processTargets(NODE_MODULES, "依赖（--all）");
else {
  console.log("\n── 依赖（--all）──");
  console.log("  跳过：如需删除 node_modules，请加 --all（之后需重新 npm ci）");
}

console.log(`\n✅ 完成${dryRun ? "（试运行）" : ""}：共释放 ${human(t1 + t2)}`);
if (!dryRun && t1 > 0) {
  console.log("   提示：需要时可执行 npm run build:web / build:native 重新生成产物");
}
