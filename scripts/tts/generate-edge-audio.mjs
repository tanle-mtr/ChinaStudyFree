#!/usr/bin/env node
/**
 * 免费离线语音包生成器（EdgeTTS，零 API Key）
 * ================================================================
 * 与 generate-audio.mjs（付费 DashScope）互补：
 *   - 音源：apps/server/src/edge-tts.ts（微软 Edge 朗读，免费）
 *   - 哈希：sha1(normalizeText(text)) —— 与 build-data.ts / OfflineAudio 完全一致
 *   - 路径：<hash[0:2]>/<hash>.opus —— 解压后可直接用
 *
 * 用法：
 *   npx tsx scripts/tts/generate-edge-audio.mjs --limit 500
 *   npx tsx scripts/tts/generate-edge-audio.mjs --limit 500 --out offline-tts
 *
 * 说明：
 *   默认抽取「最高频」的文本（题干 + 解析 + 教学），让有限的包覆盖最多场景。
 *   --limit 控制条数；未指定时生成一个精选子集（默认 800 条，约 2-4 MB）。
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { edgeTTSSynthesis } from "../../apps/server/src/edge-tts.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const OUT = path.resolve(ROOT, process.argv[process.argv.indexOf("--out") + 1] || "offline-tts");
const LIMIT = Number(process.argv[process.argv.indexOf("--limit") + 1]) || 800;
const CONCURRENCY = Number(process.argv[process.argv.indexOf("--jobs") + 1]) || 4;

function normalizeText(text) {
  return String(text ?? "").trim().replace(/\s+/g, " ");
}
function textHash(text) {
  return createHash("sha1").update(normalizeText(text), "utf8").digest("hex");
}
/** 与 build-data.ts audioFor 一致的 LaTeX 清理（送合成前读得顺） */
function forSpeech(text) {
  return normalizeText(text)
    .replace(/\\\([^)]*\\\)/g, " ")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\\(times|div|pm|frac|sqrt|pi|circ|angle|triangle|cdot|leq|geq|ne|approx|alpha|beta|gamma|theta|lambda|mu|rho|omega)\b/g, " ")
    .replace(/[{}\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 扫描题库，统计文本频次（高频优先，覆盖更多题目） */
function collectTexts() {
  const freq = new Map();
  const add = (t) => {
    const s = forSpeech(t);
    if (s.length < 2 || s.length > 180) return;
    freq.set(s, (freq.get(s) ?? 0) + 1);
  };
  const dirs = [
    path.join(ROOT, "apps", "web", "public", "data", "books"),
    path.join(ROOT, "output"),
  ];
  let files = 0;
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith(".json")) {
          files++;
          try {
            const j = JSON.parse(fs.readFileSync(p, "utf8"));
            const visit = (o) => {
              if (!o || typeof o !== "object") return;
              if (Array.isArray(o)) { o.forEach(visit); return; }
              for (const [k, v] of Object.entries(o)) {
                if (typeof v === "string" &&
                    (k === "question" || k === "q" || k === "explanation" || k === "exp" ||
                     k === "core_concept" || k === "tips" || k === "key_formula" ||
                     k === "point" || k === "common_mistakes")) add(v);
                else visit(v);
              }
            };
            visit(j);
          } catch { /* 跳过坏文件 */ }
        }
      }
    };
    walk(dir);
  }
  return { texts: [...freq.entries()].sort((a, b) => b[1] - a[1]), files };
}

/** Edge mp3 → opus（ffmpeg，与 web 端优先 opus 的规则一致） */
function toOpus(mp3, opus) {
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", mp3,
    "-c:a", "libopus", "-b:a", "24k", opus,
  ], { timeout: 30000 });
}

async function main() {
  const { texts, files } = collectTexts();
  console.log(`扫描 ${files} 个 JSON，得到 ${texts.length} 条候选文本；取前 ${LIMIT} 条`);
  if (!texts.length) throw new Error("没有可合成的文本，请先运行 npm run build:data");

  fs.mkdirSync(OUT, { recursive: true });
  const selected = texts.slice(0, LIMIT);
  const mp3Dir = path.join(OUT, ".mp3");
  fs.mkdirSync(mp3Dir, { recursive: true });

  let ok = 0, fail = 0;
  let cursor = 0;
  const total = selected.length;

  async function worker() {
    while (cursor < total) {
      const idx = cursor++;
      const [text] = selected[idx];
      const hash = textHash(text);
      const dir = path.join(OUT, hash.slice(0, 2));
      const opus = path.join(dir, `${hash}.opus`);
      if (fs.existsSync(opus)) { ok++; continue; }
      try {
        const r = await edgeTTSSynthesis(text);
        const mp3 = path.join(mp3Dir, `${hash}.mp3`);
        fs.writeFileSync(mp3, r.buffer);
        fs.mkdirSync(dir, { recursive: true });
        toOpus(mp3, opus);
        fs.unlinkSync(mp3);
        ok++;
      } catch (e) {
        fail++;
        if (fail <= 5) console.warn(`  ✗ ${text.slice(0, 40)}… → ${e.message}`);
      }
      if ((ok + fail) % 25 === 0) console.log(`  进度 ${ok + fail}/${total}（成功 ${ok} / 失败 ${fail}）`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker));
  fs.rmSync(mp3Dir, { recursive: true, force: true });

  const size = fs.readdirSync(OUT)
    .filter(f => /^[0-9a-f]{2}$/.test(f))
    .reduce((n, d) => n + fs.readdirSync(path.join(OUT, d)).length, 0);
  console.log(`完成：${size} 个 opus 文件，成功 ${ok}，失败 ${fail}`);
  console.log(`输出目录：${OUT}`);
}

main().catch(e => { console.error(e); process.exit(1); });
