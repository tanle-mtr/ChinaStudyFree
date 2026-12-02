#!/usr/bin/env node
/**
 * 校验「先教学后答题」的教学数据完整性。
 *
 * Web 的 LessonRunner.IntroCard 与安卓原生 LessonActivity.showKnowledgeIntro()
 * 都依赖 lesson.knowledge 里的 core_concept / key_formula / common_mistakes / tips。
 * 任何一节课缺了全部教学字段，用户就会「直接看到题目、没有教学」。
 *
 * 本脚本扫描构建后的每课独立 JSON（public/data/books/下各教材的 lessons 目录），
 * 确保至少有一条可展示内容；同时校验安卓整本数据里的 knowledge 也在。
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const webLessons = path.join(root, "apps/web/public/data/books");
const nativeBooks = path.join(root, "apps/native-android/app/src/main/assets/data/books");

function walk(dir, ext, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, ext, out);
    else if (e.isFile() && e.name.endsWith(ext)) out.push(p);
  }
  return out;
}

/** 至少一条非空教学内容 */
function hasTeaching(k) {
  if (!k || typeof k !== "object") return false;
  if (typeof k.core_concept === "string" && k.core_concept.trim()) return true;
  if (typeof k.key_formula === "string" && k.key_formula.trim()) return true;
  if (typeof k.tips === "string" && k.tips.trim()) return true;
  if (Array.isArray(k.common_mistakes) && k.common_mistakes.some(m => String(m ?? "").trim())) return true;
  return false;
}

let total = 0;
const bad = [];

// Web：每课独立 JSON
for (const f of walk(webLessons, ".json")) {
  if (!f.includes(`${path.sep}lessons${path.sep}`)) continue;
  const lesson = JSON.parse(fs.readFileSync(f, "utf8"));
  total++;
  if (!hasTeaching(lesson.knowledge)) bad.push(path.relative(root, f));
}

// 安卓：整本 JSON（若数据已生成）
let nativeTotal = 0;
for (const f of walk(nativeBooks, ".json")) {
  const book = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const u of book.units ?? []) {
    for (const l of u.lessons ?? []) {
      nativeTotal++;
      if (!hasTeaching(l.knowledge)) bad.push(`${path.relative(root, f)}#${l.id}`);
    }
  }
}

if (bad.length) {
  console.error(`❌ ${bad.length} 节课缺少教学内容（会导致「直接出题、没有教学」）：`);
  for (const b of bad.slice(0, 20)) console.error(`  - ${b}`);
  if (bad.length > 20) console.error(`  ... 还有 ${bad.length - 20} 个`);
  process.exit(1);
}
console.log(`✅ 教学数据完整：Web ${total} 课 + 安卓 ${nativeTotal} 课，全部含可展示的教学内容`);
