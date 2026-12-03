"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";

/**
 * 存储与缓存管理（Web / 桌面 / iOS，与安卓 StorageManager 分类对齐）
 *
 * 可清理分类：
 *  - 离线语音包     —— SW data 缓存中的 /audio/** 条目
 *  - 教材与课程缓存 —— SW data 缓存中的 /data/** 条目
 *  - 界面静态缓存   —— SW shell / static 缓存
 *  - 过期缓存       —— 非当前版本的旧缓存
 * 不可清理：
 *  - 学习进度       —— localStorage csf-progress-v1（XP/宝石/连胜/错题本）
 *
 * 所有统计都在 await 间隙让出主线程，不阻塞 UI（对齐安卓原生端性能铁律）。
 */

type CacheItem = {
  cache: string;
  url: string;
  bytes: number;
  kind: "audio" | "data" | "shell" | "static" | "other";
};

type Usage = {
  items: CacheItem[];
  progressBytes: number;
  totalBytes: number;
  quota: number;
  usage: number;
};

type CatKey = "audio" | "data" | "shell" | "other" | "progress";

const MB = 1024 * 1024;

function human(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < MB * 1024) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / (MB * 1024)).toFixed(2)} GB`;
}

function classify(cacheName: string, url: string): CacheItem["kind"] {
  const path = new URL(url, "https://local").pathname;
  if (path.startsWith("/audio/")) return "audio";
  if (path.startsWith("/data/")) return "data";
  // SW 的 shell/static 两个 cache 都装界面静态资源（HTML / chunk / 图标），
  // 归到同一类展示，避免用户看到「界面静态缓存」却算在「其它」里
  if (cacheName.includes("shell") || cacheName.includes("static")) return "shell";
  return "other";
}

const CATS: { key: CatKey; label: string; clearable: boolean; note: string }[] = [
  { key: "audio", label: "离线语音包", clearable: true, note: "清理后需重新下载，进度不受影响" },
  { key: "data", label: "教材与课程缓存", clearable: true, note: "下次打开自动重新缓存" },
  { key: "shell", label: "界面静态缓存", clearable: true, note: "仅影响加载速度" },
  { key: "other", label: "其它 / 过期缓存", clearable: true, note: "旧版本残留，可安全删除" },
  { key: "progress", label: "学习进度数据", clearable: false, note: "进度、宝石、连胜、错题本 —— 永不清理" },
];

export function StorageManagerCard() {
  const toast = useToast();
  const [state, setState] = useState<Usage | null>(null);
  const [busy, setBusy] = useState<CatKey | "all" | null>(null);
  const [supported, setSupported] = useState(true);

  const refresh = useCallback(async () => {
    if (typeof window === "undefined" || !("caches" in window)) {
      setSupported(false);
      return;
    }
    try {
      const items: CacheItem[] = [];
      const keys = await caches.keys();
      for (const name of keys) {
        const cache = await caches.open(name);
        const requests = await cache.keys();
        for (const req of requests) {
          const res = await cache.match(req);
          if (!res) continue;
          let bytes = Number(res.headers.get("content-length") ?? "0");
          if (!bytes) {
            try { bytes = (await res.clone().blob()).size; } catch { bytes = 0; }
          }
          items.push({ cache: name, url: req.url, bytes, kind: classify(name, req.url) });
        }
        // 每个 cache 之间让出主线程
        await new Promise(r => setTimeout(r, 0));
      }
      let progressBytes = 0;
      try {
        const raw = localStorage.getItem("csf-progress-v1");
        if (raw) progressBytes = new Blob([raw]).size;
      } catch { /* 隐私模式忽略 */ }
      let usage = 0, quota = 0;
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        usage = est.usage ?? 0;
        quota = est.quota ?? 0;
      }
      setState({
        items,
        progressBytes,
        totalBytes: items.reduce((s, i) => s + i.bytes, 0),
        quota,
        usage,
      });
    } catch {
      setSupported(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const catBytes = (key: CatKey): number => {
    if (!state) return 0;
    if (key === "progress") return state.progressBytes;
    if (key === "other") return state.items.filter(i => i.kind === "other").reduce((s, i) => s + i.bytes, 0);
    return state.items.filter(i => i.kind === key).reduce((s, i) => s + i.bytes, 0);
  };

  /** 删除指定分类的缓存条目（只碰 Cache Storage，绝不碰 localStorage） */
  const clearCat = useCallback(async (key: CatKey) => {
    if (!state || key === "progress") return;
    setBusy(key);
    try {
      const doomed = state.items.filter(i =>
        i.kind === key
      );
      const byCache = new Map<string, string[]>();
      for (const d of doomed) {
        const arr = byCache.get(d.cache) ?? [];
        arr.push(d.url);
        byCache.set(d.cache, arr);
      }
      let deletedBytes = 0;
      for (const [name, urls] of byCache) {
        const cache = await caches.open(name);
        const results = await Promise.all(urls.map(u => cache.delete(u)));
        // cache.delete 返回 false 表示条目已不在（可能已被 SW 清理），不该算进释放量
        const bytesByUrl = new Map(doomed.filter(d => d.cache === name).map(d => [d.url, d.bytes]));
        results.forEach((ok, idx) => { if (ok) deletedBytes += bytesByUrl.get(urls[idx]) ?? 0; });
      }
      playSfx("tap");
      toast.success(deletedBytes > 0
        ? `已释放 ${human(deletedBytes)}，学习进度未受影响`
        : "该分类暂无可清理缓存");
      await refresh();
    } catch {
      toast.error("清理失败，请重试");
    } finally { setBusy(null); }
  }, [state, refresh, toast]);

  const clearAll = useCallback(async () => {
    if (!state) return;
    setBusy("all");
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
      playSfx("tap");
      toast.success("全部缓存已清理，学习进度未受影响");
      await refresh();
    } catch {
      toast.error("清理失败，请重试");
    } finally { setBusy(null); }
  }, [state, refresh, toast]);

  const unregisterSW = useCallback(async () => {
    if (!("serviceWorker" in navigator)) return;
    setBusy("all");
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
      await clearAll();
      toast.success("离线功能已重置，刷新后生效");
    } catch {
      toast.error("重置失败，请重试");
    } finally { setBusy(null); }
  }, [clearAll, toast]);

  if (!supported) return null;

  const clearableTotal = CATS.filter(c => c.clearable).reduce((s, c) => s + catBytes(c.key), 0);

  return (
    <section
      className="bg-white rounded-3xl border-2 border-bg-softer p-5 mt-6"
      style={{ boxShadow: "0 4px 0 0 var(--shadow-card-color)" }}
      aria-label="存储与缓存"
    >
      <div className="flex items-center justify-between mb-1">
        <div className="text-base font-extrabold text-ink">🧹 存储与缓存</div>
        <span className="text-[10px] text-ink-softer uppercase tracking-wider">省空间</span>
      </div>
      <div className="text-xs text-ink-light mb-3">
        清理离线缓存释放空间；学习进度、宝石、连胜和错题本始终保留
      </div>

      <div className="space-y-2 mb-4">
        {CATS.map(cat => {
          const bytes = catBytes(cat.key);
          return (
            <div key={cat.key} className="flex items-center gap-2 rounded-2xl bg-bg-soft border-2 border-bg-softer px-3 py-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-ink">{cat.label}</span>
                  {!cat.clearable && (
                    <span className="text-[9px] font-extrabold text-secondary bg-secondary/10 rounded-full px-1.5">保留</span>
                  )}
                </div>
                <div className="text-[10px] text-ink-softer mt-0.5 truncate">{cat.note}</div>
              </div>
              <span className="text-xs font-extrabold text-ink tabular-nums shrink-0">{human(bytes)}</span>
              {cat.clearable && (
                <button
                  type="button"
                  disabled={busy !== null || bytes === 0}
                  onClick={() => void clearCat(cat.key)}
                  className="shrink-0 h-7 px-2 rounded-xl text-[11px] font-extrabold border-2 border-bg-softer bg-white text-ink-light hover:border-danger/40 hover:text-danger transition-colors disabled:opacity-40"
                >
                  {busy === cat.key ? "清理中" : "清理"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-ink-softer mb-3">
        <span>可清理共 {human(clearableTotal)}</span>
        <span>已用 {state ? human(state.usage) : "…"} / 配额 {state?.quota ? human(state.quota) : "未提供"}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy !== null || clearableTotal === 0}
          onClick={() => void clearAll()}
          className="h-9 px-4 inline-flex items-center rounded-2xl text-sm font-extrabold border-2 border-cardinal bg-cardinal text-white hover:opacity-90 transition-colors disabled:opacity-40"
          style={{ boxShadow: "0 3px 0 0 #C92A2A" }}
        >
          {busy === "all" ? "清理中…" : "一键清理全部缓存"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void unregisterSW()}
          className="h-9 px-4 inline-flex items-center rounded-2xl text-sm font-extrabold border-2 border-bg-softer bg-white text-ink-light hover:border-primary/40 transition-colors disabled:opacity-40"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          重置离线功能
        </button>
      </div>
    </section>
  );
}
