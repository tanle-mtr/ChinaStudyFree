#!/usr/bin/env node
/**
 * 清理 Next.js 静态导出里的 RSC payload 纯文本副本（*.txt）。
 *
 * 背景：
 *   next 15 生成 3682 个、next 16 生成 20950 个 `.txt` 文件，内容是 RSC
 *   flight payload 的纯文本副本（index.txt / __next._full.txt / __next.__PAGE__.txt …），
 *   实测占静态产物 **144MB**。
 *
 *   本项目**全部使用硬跳转**（`<a>` 而非 `<Link>`、不用 `router.push`），
 *   静态导出产物里的 HTML 也不引用任何 `.txt`（已实测 grep 为空），
 *   所以这些文件对部署毫无作用 —— 只是让上传变慢、CDN 流量浪费。
 *
 * 安全性：
 *   - 只删 `.txt`，HTML / JS / CSS / JSON / 图片一律不动
 *   - 若站点将来改用客户端路由（<Link>），删掉会导致 RSC 请求 404，
 *     所以脚本会先检查 HTML 是否引用 .txt，引用了就跳过并警告
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 脚本在 apps/web/scripts/ → out 在 apps/web/out
const OUT = path.resolve(__dirname, "..", "out");

if (!fs.existsSync(OUT)) {
  console.log("ℹ️  out 目录不存在，跳过");
  process.exit(0);
}

/** 递归收集 .txt */
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile() && e.name.endsWith(".txt")) out.push(p);
  }
  return out;
}

/** 抽样检查 HTML 是否引用 .txt（有引用则说明需要 RSC payload，不能删） */
const htmlSamples = [];
function collectHtml(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collectHtml(p, out);
    else if (e.isFile() && e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

const htmls = collectHtml(OUT);
let referenced = 0;
for (const h of htmls.slice(0, 200)) {
  const s = fs.readFileSync(h, "utf8");
  if (/\.txt["'\s)]/.test(s)) referenced++;
}

if (referenced > 0) {
  console.log(
    `⚠️  抽样 ${Math.min(htmls.length, 200)} 个 HTML 中有 ${referenced} 个引用了 .txt，` +
    "说明站点可能用到客户端路由（RSC），为安全起见不删除。",
  );
  process.exit(0);
}

const txts = walk(OUT);
let bytes = 0;
let removed = 0;
for (const f of txts) {
  try {
    bytes += fs.statSync(f).size;
    fs.unlinkSync(f);
    removed++;
  } catch {
    /* 忽略 */
  }
}

const mb = (bytes / 1024 / 1024).toFixed(1);
console.log(`🧹 已清理 ${removed} 个 RSC payload 文件，释放 ${mb} MB`);

// 清理空目录
function pruneEmpty(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.isDirectory()) pruneEmpty(path.join(dir, e.name));
  }
  try {
    if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  } catch {
    /* 忽略 */
  }
}
pruneEmpty(OUT);
