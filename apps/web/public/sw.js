/**
 * 聪聪学堂 Service Worker（critic-7）
 *
 * 策略：
 *   - 壳层（导航请求 / manifest / 图标）：网络优先，失败回缓存 —— 离线也能进入上次访问过的页面
 *   - 课程数据 JSON（/data/**）与 TTS 音频（/audio/**）：stale-while-revalidate
 *     —— 先用缓存秒开，后台悄悄刷新
 *   - 静态构建产物（/_next/static/**，内容寻址不变）：缓存优先
 *
 * next 静态导出（output: "export"）下手写注册即可，注册脚本在 layout.tsx。
 */

// 版本号由构建期生成的 sw-precache.json 提供（资源 hash）。
// 之前硬编码 v1 导致缓存名永不变，旧缓存永不失效、无限增长。
// 降级：清单读不到时用固定 fallback，保证离线 SW 仍能安装。
const FALLBACK_VERSION = "v1";
let SHELL_CACHE = `ctsf-shell-${FALLBACK_VERSION}`;
let DATA_CACHE = `ctsf-data-${FALLBACK_VERSION}`;
let STATIC_CACHE = `ctsf-static-${FALLBACK_VERSION}`;

async function initVersion() {
  try {
    const res = await fetch("/sw-precache.json", { cache: "no-store" });
    if (!res.ok) return;
    const meta = await res.json();
    const version = typeof meta.version === "string" && /^v[0-9a-f]+$/.test(meta.version)
      ? meta.version : FALLBACK_VERSION;
    SHELL_CACHE = `ctsf-shell-${version}`;
    DATA_CACHE = `ctsf-data-${version}`;
    STATIC_CACHE = `ctsf-static-${version}`;
  } catch { /* 离线：沿用 fallback */ }
}

const SHELL_PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

/**
 * 构建期生成的首屏资源清单（JS/CSS/字体，文件名带 hash 会变）。
 * 预缓存后二次访问与离线启动无需再逐个请求 13+ 个 chunk。
 * 清单不存在或单个资源失败都不阻塞安装。
 */
async function precacheList() {
  try {
    const res = await fetch("/sw-precache.json", { cache: "no-store" });
    if (!res.ok) return SHELL_PRECACHE;
    const meta = await res.json();
    const urls = Array.isArray(meta) ? meta : meta.urls;
    return Array.isArray(urls) ? [...new Set([...SHELL_PRECACHE, ...urls])] : SHELL_PRECACHE;
  } catch {
    return SHELL_PRECACHE;
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    initVersion()
      .then(() => precacheList())
      .then(list => caches.open(SHELL_CACHE)
        .then(cache => Promise.allSettled(list.map(u => cache.add(u)))))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await initVersion(); // SW 可能被浏览器重启，变量回到 fallback；这里重新读取版本
    const keep = new Set([SHELL_CACHE, DATA_CACHE, STATIC_CACHE]);
    const keys = await caches.keys();
    // 只清理 ctsf- 开头的旧版本缓存；离线读不到版本时（fallback）保留全部，
    // 避免误删正在用的新版缓存导致离线能力丢失。
    const versionKnown = SHELL_CACHE !== `ctsf-shell-${FALLBACK_VERSION}`;
    const doomed = keys.filter(k => k.startsWith("ctsf-") && !keep.has(k));
    if (versionKnown) await Promise.all(doomed.map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

/** stale-while-revalidate：缓存秒回 + 后台刷新 */
async function staleWhileRevalidate(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(res => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

/** 网络优先，失败回缓存（导航壳层） */
async function networkFirst(cacheName, request, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (e) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw e;
  }
}

/** 缓存优先（内容寻址的静态产物） */
async function cacheFirst(cacheName, request) {
  // 首屏资源已在 install 时预缓存进 SHELL_CACHE，先查它避免重复下载/重复存储
  const shell = await caches.open(SHELL_CACHE);
  const precached = await shell.match(request);
  if (precached) return precached;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 课程 JSON 与音频：stale-while-revalidate
  if (url.pathname.startsWith("/data/") || url.pathname.startsWith("/audio/")) {
    event.respondWith(staleWhileRevalidate(DATA_CACHE, request));
    return;
  }

  // 内容寻址静态产物：缓存优先
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(STATIC_CACHE, request));
    return;
  }

  // 页面导航（壳层）：网络优先，离线回缓存 / 首页兜底
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(SHELL_CACHE, request, "/"));
    return;
  }

  // 其余同源静态资源（manifest / 图标 / 字体等）：SWR
  event.respondWith(staleWhileRevalidate(SHELL_CACHE, request));
});
