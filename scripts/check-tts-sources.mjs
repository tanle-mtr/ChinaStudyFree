#!/usr/bin/env node
/**
 * 离线语音包下载源可用性检查
 * ================================================================
 * 防止再次出现「客户端写死版本 + 资产从未发布」的死链：
 *   1. 查询 GitHub 最新 Release，确认 ChinaStudyFree-Offline-TTS.zip 存在；
 *   2. 对 GitHub 永久链接 + 各镜像做 Range GET 探测，校验不是伪装 200 的 HTML 404 页；
 *   3. 输出可用源清单，CI 可定时跑。
 *
 * 用法：node scripts/check-tts-sources.mjs [--json]
 */
import { execFileSync } from "node:child_process";

const ASSET = "ChinaStudyFree-Offline-TTS.zip";
const REPO = "tanle-mtr/ChinaStudyFree";
const ORIGIN = `https://github.com/${REPO}/releases/latest/download/${ASSET}`;
const MIRRORS = [
  ["GitHub 原站", ""],
  ["ghfast.top", "https://ghfast.top/"],
  ["gh-proxy.com", "https://gh-proxy.com/"],
  ["ghproxy.net", "https://ghproxy.net/"],
  ["ghproxy.cc", "https://ghproxy.cc/"],
  ["moeyy.xyz", "https://github.moeyy.xyz/"],
  ["gitmirror.com", "https://hub.gitmirror.com/"],
];
const JSON_MODE = process.argv.includes("--json");

function gh(args) {
  return execFileSync("gh", ["api", ...args], { encoding: "utf8", timeout: 30000 });
}

async function probe(label, prefix) {
  const t0 = Date.now();
  try {
    const res = await fetch(prefix + ORIGIN, {
      method: "GET",
      headers: { Range: "bytes=0-0", "User-Agent": "ChinaStudyFree-Check/1.0" },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    const type = res.headers.get("content-type") || "";
    const len = Number(res.headers.get("content-length") || "0");
    const ok = (res.status === 200 || res.status === 206) &&
      len !== 0 && !type.includes("text/html");
    return { label, ok, status: res.status, type, bytes: len, ms: Date.now() - t0 };
  } catch (e) {
    return { label, ok: false, error: e.message, ms: Date.now() - t0 };
  }
}

async function main() {
  let release = null;
  let asset = null;
  try {
    release = JSON.parse(gh(["repos/" + REPO + "/releases/latest"]));
    asset = (release.assets || []).find(a => a.name === ASSET);
  } catch (e) {
    if (!JSON_MODE) console.error("⚠️  查询最新 Release 失败:", e.message);
  }

  const results = [];
  for (const [label, prefix] of MIRRORS) results.push(await probe(label, prefix));
  const usable = results.filter(r => r.ok);

  if (JSON_MODE) {
    console.log(JSON.stringify({
      asset: ASSET,
      release: release?.tag_name ?? null,
      assetPresent: !!asset,
      assetSize: asset?.size ?? null,
      usable: usable.length,
      sources: results,
    }, null, 2));
  } else {
    console.log(`资产：${ASSET}`);
    console.log(`最新 Release：${release?.tag_name ?? "(查询失败)"}`);
    console.log(`资产存在：${asset ? `✅ ${(asset.size / 1048576).toFixed(1)} MB` : "❌ 不存在（所有下载都会失败）"}`);
    console.log("\n下载源探测：");
    for (const r of results) {
      const mark = r.ok ? "✅" : "❌";
      const detail = r.ok
        ? `HTTP ${r.status} · ${r.ms}ms`
        : (r.error || `HTTP ${r.status} · ${r.type || "无响应"}`);
      console.log(`  ${mark} ${r.label.padEnd(16)} ${detail}`);
    }
    console.log(`\n可用源 ${usable.length}/${results.length}`);
  }

  if (!asset || usable.length === 0) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
