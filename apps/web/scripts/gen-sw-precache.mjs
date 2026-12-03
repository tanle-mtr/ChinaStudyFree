#!/usr/bin/env node
/**
 * 生成 sw-precache.json：把首页 HTML 引用的 JS/CSS/字体写进 Service Worker 预缓存清单。
 *
 * Next 静态导出的 chunk 文件名带 hash，每次构建都变；硬编码到 sw.js 会失效。
 * 本脚本在构建后扫描 out/index.html，把首屏资源写到 out/sw-precache.json，
 * SW 在 install 时读取并预缓存，二次访问/离线启动不再逐个请求十几个 chunk。
 *
 * 安全性：只收集本站 /_next/static/ 同路径资源，跳过外链与 data URL。
 */
import fs from "fs";
import path from "path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "..", "out");
const indexHtml = path.join(OUT, "index.html");

if (!fs.existsSync(indexHtml)) {
  console.log("ℹ️  index.html 不存在，跳过 SW 预缓存清单生成");
  process.exit(0);
}

const html = fs.readFileSync(indexHtml, "utf8");
// 匹配 src="/..." href="/..." 里 /_next/static/ 开头的资源
const refs = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"#?]+)"/g)]
  .map(m => m[1])
  .filter(u => /\.(js|css|woff2?)(\.js)?$/.test(u));

const urls = [...new Set(refs)].sort();
// 用清单内容生成版本 hash：每次构建资源变了，SW 缓存名就变，
// 旧的 shell/static cache 会在 activate 时被清理（否则永不失效、无限增长）。
const version = `v${crypto.createHash("sha256").update(urls.join("\n")).digest("hex").slice(0, 10)}`;
fs.writeFileSync(path.join(OUT, "sw-precache.json"),
  JSON.stringify({ version, urls }), "utf8");
console.log(`✅ SW 预缓存清单：${urls.length} 个首屏资源（版本 ${version}）`);
