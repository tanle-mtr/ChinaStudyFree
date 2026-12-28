/**
 * 关键帧预审：在云端 bundle 一次，渲染 8 张代表帧上传到 artifact。
 * 本机只下载 PNG 查看中文字形与排版，不做任何重活。
 */
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.join(root, "out-stills");
fs.mkdirSync(outDir, { recursive: true });

const TOTAL = 930;
// 覆盖每个场景的代表时刻（帧号需与 Promo.tsx 的总长一致）
const stills = [
  ["01-intro", 100],
  ["02-platforms", 225],
  ["03-teach-intro", 345],
  ["04-teach-correct", 440],
  ["05-numbers", 590],
  ["06-game", 745],
  ["07-outro", 905],
  ["08-outro-mid", 845],
];

console.log("Bundling...");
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
console.log(`Composition: ${composition.width}x${composition.height} ${composition.fps}fps ${composition.durationInFrames}f`);

for (const [name, frame] of stills) {
  if (frame >= composition.durationInFrames) continue;
  const output = path.join(outDir, `${name}-f${frame}.png`);
  console.log(`Rendering still ${name} @ frame ${frame} ...`);
  await renderStill({
    composition,
    serveUrl,
    frame,
    output,
    imageFormat: "png",
    chromiumOptions: { gl: "swangle" },
    logLevel: "warn",
  });
}
console.log("Done. Stills in", outDir);
