/**
 * 分片渲染：渲染 [start, end] 帧区间为无声 mp4（音轨在 assemble 阶段统一混音，保证连续无断点）。
 * 用法：node scripts/render-chunk.mjs <index> <start> <end> <concurrency>
 */
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const idx = Number(process.argv[2] ?? 0);
const start = Number(process.argv[3] ?? 0);
const end = Number(process.argv[4] ?? 239);
const concurrency = Number(process.argv[5] ?? 2);

const outDir = path.join(root, "out-chunks");
fs.mkdirSync(outDir, { recursive: true });
const output = path.join(outDir, `part-${idx}.mp4`);

console.log(`Bundling for chunk ${idx} frames [${start}, ${end}] concurrency=${concurrency}`);
const serveUrl = await bundle({
  entryPoint: path.join(root, "src/index.ts"),
  publicDir: path.join(root, "public"),
  onProgress: () => {},
});

const composition = await selectComposition({
  serveUrl,
  id: "Promo",
  chromiumOptions: { gl: "swangle" },
});

let lastPct = -10;
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 18,
  pixelFormat: "yuv420p",
  muted: true, // 只渲画面，音轨最后统一合成
  frameRange: [start, end],
  concurrency,
  outputLocation: output,
  imageFormat: "jpeg",
  jpegQuality: 95,
  chromiumOptions: { gl: "swangle" },
  timeoutInMilliseconds: 120000,
  onProgress: ({ progress }) => {
    const pct = Math.floor(progress * 100);
    if (pct >= lastPct + 10) {
      lastPct = pct;
      console.log(`chunk ${idx}: ${pct}%`);
    }
  },
});

console.log(`chunk ${idx} saved -> ${output}`);
