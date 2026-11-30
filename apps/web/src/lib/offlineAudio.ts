"use client";

/**
 * offlineAudio.ts — Web / 桌面(Tauri) / iOS(Capacitor) 共用的离线语音包管理
 *
 * 与安卓端 OfflineAudio.java / MirrorDownloader.java 对齐：
 *   1. 从 GitHub latest Release 解析资产直链（不写死版本号）；
 *   2. 原站 + 多个国内镜像并发测速，只保留浏览器可跨域读取的源；
 *   3. 下载 zip → 浏览器原生 DecompressionStream 解压 → 写进 Service Worker
 *      使用的 Cache Storage（/audio/<xx>/<hash>.opus），之后 SW 命中缓存，
 *      完全离线朗读；
 *   4. 网络/CORS 都不可用时，允许从本地 zip 文件安装（手动下载兜底）。
 *
 * 设计约束：
 *   - 不新增任何 npm 依赖，ZIP 解析与 inflate 全部用 Web 原生 API；
 *   - 绝不碰 localStorage 的 csf-progress-v1（学习进度）；
 *   - 资产与安卓端同名：ChinaStudyFree-Offline-TTS.zip。
 */

export const TTS_ASSET = "ChinaStudyFree-Offline-TTS.zip";
export const RELEASES_PAGE = "https://github.com/tanle-mtr/ChinaStudyFree/releases";

const API_LATEST =
  "https://api.github.com/repos/tanle-mtr/ChinaStudyFree/releases/latest";
const FALLBACK_URL =
  `https://github.com/tanle-mtr/ChinaStudyFree/releases/latest/download/${TTS_ASSET}`;

/** 与 MirrorDownloader.java 同一份镜像表；浏览器侧会自动淘汰不带 CORS 的源 */
const MIRRORS = [
  "", // GitHub 原站（通常无 CORS，会被 fetch 自动淘汰）
  "https://gh-proxy.com/",
  "https://ghfast.top/",
  "https://ghproxy.net/",
  "https://ghproxy.cc/",
  "https://github.moeyy.xyz/",
  "https://hub.gitmirror.com/",
];

const META_KEY = "csf-offline-audio-v1";
const DATA_CACHE_PREFIX = "ctsf-data-";
const AUDIO_PREFIX = "/audio/";

export type InstallPhase =
  | "resolving"
  | "probing"
  | "downloading"
  | "unpacking"
  | "done";

export type InstallProgress = {
  phase: InstallPhase;
  percent: number;
  message: string;
};

export type OfflineAudioMeta = {
  tag: string;
  count: number;
  bytes: number;
  installedAt: number;
};

// ============================================================
// 元数据
// ============================================================

export function getOfflineAudioMeta(): OfflineAudioMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as OfflineAudioMeta;
    if (!m || typeof m.count !== "number" || m.count <= 0) return null;
    return m;
  } catch {
    return null;
  }
}

function saveMeta(meta: OfflineAudioMeta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* 隐私模式下 localStorage 可能不可写，不影响本次安装 */
  }
}

/** 找到 SW 正在使用的音频缓存（版本升级后自动跟随最新一个） */
async function audioCacheName(): Promise<string> {
  if (typeof caches === "undefined") return `${DATA_CACHE_PREFIX}v1`;
  const keys = (await caches.keys()).filter(k => k.startsWith(DATA_CACHE_PREFIX)).sort();
  return keys[keys.length - 1] ?? `${DATA_CACHE_PREFIX}v1`;
}

/** 卸载：删除 /audio/ 缓存条目与元数据，学习进度不受影响 */
export async function clearOfflineAudio(): Promise<number> {
  if (typeof caches === "undefined") return 0;
  let removed = 0;
  for (const key of await caches.keys()) {
    if (!key.startsWith(DATA_CACHE_PREFIX)) continue;
    const cache = await caches.open(key);
    for (const req of await cache.keys()) {
      let path = "";
      try {
        path = new URL(req.url).pathname;
      } catch {
        continue;
      }
      if (path.startsWith(AUDIO_PREFIX)) {
        if (await cache.delete(req)) removed++;
      }
    }
  }
  try {
    localStorage.removeItem(META_KEY);
  } catch {
    /* 忽略 */
  }
  return removed;
}

// ============================================================
// 下载源解析 + 并发测速
// ============================================================

function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return (AbortSignal as unknown as { timeout: (n: number) => AbortSignal }).timeout(ms);
  }
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

async function resolveAssetUrl(): Promise<{ url: string; tag: string }> {
  try {
    const r = await fetch(API_LATEST, {
      headers: { Accept: "application/vnd.github+json" },
      signal: timeoutSignal(10000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = (await r.json()) as {
      tag_name?: string;
      assets?: { name?: string; browser_download_url?: string }[];
    };
    const asset = data.assets?.find(a => a.name === TTS_ASSET);
    if (!asset?.browser_download_url) throw new Error("最新 Release 没有语音包资产");
    return { url: asset.browser_download_url, tag: data.tag_name ?? "" };
  } catch {
    // API 不可达时退回永久链接（随后仍会经过镜像测速）
    return { url: FALLBACK_URL, tag: "" };
  }
}

/**
 * 原站 + 镜像并发探测：只接受浏览器能真正读到内容的源。
 * GitHub 原站不返回 CORS 头，fetch 会自然失败并被淘汰。
 */
async function pickFastest(url: string): Promise<string> {
  const probes = MIRRORS.map(async prefix => {
    try {
      const t0 = performance.now();
      const r = await fetch(prefix + url, {
        headers: { Range: "bytes=0-0" },
        cache: "no-store",
        signal: timeoutSignal(7000),
      });
      if (r.ok || r.status === 206) {
        await r.arrayBuffer(); // 确保 CORS 放读、数据可取，而不只是头可用
        return { prefix, ms: performance.now() - t0 };
      }
    } catch {
      /* CORS / 超时 / 镜像不可用 → 淘汰 */
    }
    return null;
  });
  const results = (await Promise.all(probes)).filter(
    (x): x is { prefix: string; ms: number } => x !== null,
  );
  if (results.length === 0) throw new Error("所有下载源均不可读，请在浏览器手动下载后从本地文件安装");
  results.sort((a, b) => a.ms - b.ms);
  return results[0].prefix;
}

// ============================================================
// 带进度的流式下载
// ============================================================

async function downloadZip(
  url: string,
  onProgress: (percent: number) => void,
): Promise<ArrayBuffer> {
  const r = await fetch(url, { signal: timeoutSignal(10 * 60 * 1000) });
  if (!r.ok) throw new Error(`下载失败：HTTP ${r.status}`);
  const total = Number(r.headers.get("content-length") ?? 0);
  if (!r.body) return r.arrayBuffer();

  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      if (total > 0) onProgress(Math.min(99, Math.round((received * 100) / total)));
    }
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

// ============================================================
// ZIP（本地目录 + deflate-raw）解析，零依赖
// ============================================================

type ZipEntry = {
  name: string;
  method: number;
  compressedSize: number;
  localOffset: number;
};

function findEocd(dv: DataView): number {
  const end = dv.byteLength - 22;
  const min = Math.max(0, end - 0xffff);
  for (let i = end; i >= min; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) return i;
  }
  return -1;
}

function parseZip(buf: ArrayBuffer): ZipEntry[] {
  const dv = new DataView(buf);
  const eocd = findEocd(dv);
  if (eocd < 0) throw new Error("不是有效的 zip 文件");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const out: ZipEntry[] = [];
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("zip 目录损坏");
    const method = dv.getUint16(p + 10, true);
    const compressedSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const localOffset = dv.getUint32(p + 42, true);
    const name = decoder.decode(new Uint8Array(buf, p + 46, nameLen));
    out.push({ name, method, compressedSize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** 只接受 `<hash前2位>/<sha1>.opus`，兼容 `./` 与一层顶层目录 */
function audioPath(name: string): string | null {
  let n = name.replace(/\\/g, "/").replace(/^\.\//, "");
  const parts = n.split("/");
  if (parts.length > 2) n = parts.slice(1).join("/");
  return /^[0-9a-f]{2}\/[0-9a-f]{40}\.opus$/i.test(n) ? n.toLowerCase() : null;
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("浏览器不支持解压，请升级到新版 Chrome / Edge / Safari 16.4+");
  }
  const stream = new Blob([bytes as BlobPart]).stream();
  const inflated = stream.pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(inflated).arrayBuffer());
}

/**
 * 把 zip 中的音频写进 SW 缓存。逐条写入、每 16 条让出主线程，
 * 避免 491 个文件一次性解压导致页面卡顿。
 */
async function unpackToCache(
  buf: ArrayBuffer,
  tag: string,
  onProgress: (percent: number) => void,
): Promise<OfflineAudioMeta> {
  const cache = await caches.open(await audioCacheName());
  const entries = parseZip(buf).filter(e => audioPath(e.name) !== null);
  const dv = new DataView(buf);
  const decoder = new TextDecoder();
  let count = 0;
  let bytes = 0;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const nameLen = dv.getUint16(e.localOffset + 26, true);
    const extraLen = dv.getUint16(e.localOffset + 28, true);
    const start = e.localOffset + 30 + nameLen + extraLen;
    // 校验本地头的文件名与目录项一致，防止错位写入
    const localName = decoder.decode(new Uint8Array(buf, e.localOffset + 30, nameLen));
    if (audioPath(localName) !== audioPath(e.name)) continue;
    const raw = new Uint8Array(buf, start, e.compressedSize);
    const data = e.method === 0 ? raw : await inflateRaw(raw);
    const path = audioPath(e.name)!;

    await cache.put(
      new Request(new URL(AUDIO_PREFIX + path, window.location.origin).toString()),
      new Response(new Blob([data as BlobPart]), {
        headers: {
          "Content-Type": "audio/ogg; codecs=opus",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-CSF-Offline": "1",
        },
      }),
    );
    count++;
    bytes += data.byteLength;
    onProgress(Math.round(((i + 1) * 100) / entries.length));
    if (i % 16 === 15) await new Promise<void>(r => setTimeout(r, 0));
  }

  if (count === 0) throw new Error("语音包里没有找到可安装的音频");
  const meta: OfflineAudioMeta = {
    tag,
    count,
    bytes,
    installedAt: Date.now(),
  };
  saveMeta(meta);
  return meta;
}

// ============================================================
// 对外入口
// ============================================================

export type InstallSource =
  | { kind: "network" }
  | { kind: "file"; file: File };

/**
 * 下载 / 读取语音包并安装到浏览器缓存。
 * 失败会抛出带中文说明的 Error，由 UI 展示并显示手动下载入口。
 */
export async function installOfflineAudio(
  source: InstallSource,
  onProgress: (p: InstallProgress) => void,
): Promise<OfflineAudioMeta> {
  if (typeof caches === "undefined") {
    throw new Error("当前浏览器不支持离线缓存，请使用新版 Chrome / Edge / Safari");
  }
  const report = (phase: InstallPhase, percent: number, message: string) =>
    onProgress({ phase, percent, message });

  report("resolving", 0, "正在查询最新语音包…");
  const { url, tag } =
    source.kind === "file"
      ? { url: "", tag: "local-file" }
      : await resolveAssetUrl();

  let buf: ArrayBuffer;
  if (source.kind === "file") {
    report("downloading", 0, "正在读取本地文件…");
    buf = await source.file.arrayBuffer();
  } else {
    report("probing", 0, "正在测速选择下载源…");
    const prefix = await pickFastest(url);
    report("downloading", 0, "正在下载语音包…");
    buf = await downloadZip(prefix + url, p =>
      report("downloading", p, `正在下载语音包 ${p}%`),
    );
  }

  report("unpacking", 0, "正在安装离线语音…");
  const meta = await unpackToCache(buf, tag, p =>
    report("unpacking", p, `正在安装离线语音 ${p}%`),
  );
  report("done", 100, "安装完成");
  return meta;
}

/** 供文档/调试：当前 SW 音频缓存中的条目数 */
export async function countCachedAudio(): Promise<number> {
  if (typeof caches === "undefined") return 0;
  let total = 0;
  for (const key of await caches.keys()) {
    if (!key.startsWith(DATA_CACHE_PREFIX)) continue;
    const cache = await caches.open(key);
    for (const req of await cache.keys()) {
      try {
        if (new URL(req.url).pathname.startsWith(AUDIO_PREFIX)) total++;
      } catch {
        /* 忽略非法 URL */
      }
    }
  }
  return total;
}
