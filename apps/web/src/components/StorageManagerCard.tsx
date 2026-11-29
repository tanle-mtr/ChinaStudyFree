"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";

/**
 * 存储与缓存管理（Web / PWA）
 *
 * 可清理的内容：
 *  - Cache Storage：Service Worker 缓存的教材 JSON、音频与静态壳层
 *  - 离线语音包（IndexedDB / Cache，见 sw.js 的 audio 缓存）
 *
 * 不可清理：学习进度（localStorage 的 csf-progress-v1）—— 本组件完全不碰它。
 */

type Usage = {
  usage: number;
  quota: number;
  cacheCount: number;
  cacheBytes: number;
};

const MB = 1024 * 1024;

function human(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < MB * 1024) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / (MB * 1024)).toFixed(2)} GB`;
}

export function StorageManagerCard() {
  const showToast = useToast();
  const [state, setState] = useState<Usage | null>(null);
  const [busy, setBusy] = useState(false);
  const [supported, setSupported] = useState(true);

  const refresh = useCallback(async () => {
    if (typeof window === "undefined" || !("caches" in window)) {
      setSupported(false);
      return;
    }
    try {
      const keys = await caches.keys();
      let total = 0;
      let count = 0;
      for (const key of keys) {
        const cache = await caches.open(key);
        const requests = await cache.keys();
        count += requests.length;
        for (const req of requests) {
          const res = await cache.match(req);
          if (!res) continue;
          const len = Number(res.headers.get("content-length") ?? "0");
          if (len > 0) {
            total += len;
          } else {
            try {
              const blob = await res.clone().blob();
              total += blob.size;
            } catch {
              /* 忽略无法读取的条目 */
            }
          }
        }
      }
      let usage = 0;
      let quota = 0;
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        usage = est.usage ?? 0;
        quota = est.quota ?? 0;
      }
      setState({ usage, quota, cacheCount: count, cacheBytes: total });
    } catch {
      setSupported(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const clearCaches = useCallback(async () => {
    if (!("caches" in window)) return;
    setBusy(true);
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
      await refresh();
      playSfx("tap");
      showToast.success("缓存已清理，学习进度未受影响");
    } catch {
      showToast.error("清理失败，请重试");
    } finally {
      setBusy(false);
    }
  }, [refresh, showToast]);

  const unregisterSW = useCallback(async () => {
    if (!("serviceWorker" in navigator)) return;
    setBusy(true);
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
      await clearCaches();
      showToast.success("离线缓存已重置，刷新后生效");
    } catch {
      showToast.error("重置失败，请重试");
    } finally {
      setBusy(false);
    }
  }, [clearCaches, showToast]);

  if (!supported) return null;

  return (
    <section
      className="bg-white rounded-3xl border-2 border-bg-softer p-5 mt-6"
      style={{ boxShadow: "0 4px 0 0 var(--shadow-card-color)" }}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="text-base font-extrabold text-ink">存储与缓存</div>
        <span className="text-[10px] text-ink-softer uppercase tracking-wider">
          省空间
        </span>
      </div>
      <div className="text-xs text-ink-light mb-3">
        清理离线缓存，释放浏览器占用；学习进度、宝石与错题本不受影响
      </div>

      <div className="space-y-1.5 mb-4">
        <StorageRow
          label="已用存储"
          value={state ? human(state.usage) : "统计中…"}
        />
        <StorageRow
          label="可用配额"
          value={state && state.quota > 0 ? human(state.quota) : "浏览器未提供"}
        />
        <StorageRow
          label="离线缓存条目"
          value={state ? `${state.cacheCount} 项` : "统计中…"}
        />
        <StorageRow
          label="缓存内容大小"
          value={state ? human(state.cacheBytes) : "统计中…"}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={clearCaches}
          className="h-9 px-4 inline-flex items-center rounded-2xl text-sm font-extrabold border-2 border-primary bg-white text-primary hover:bg-primary/5 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 3px 0 0 #58A700" }}
        >
          {busy ? "清理中…" : "清理离线缓存"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={unregisterSW}
          className="h-9 px-4 inline-flex items-center rounded-2xl text-sm font-extrabold border-2 border-bg-softer bg-white text-ink-light hover:border-primary/40 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          重置离线功能
        </button>
      </div>
    </section>
  );
}

function StorageRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-light">{label}</span>
      <span className="font-extrabold text-ink">{value}</span>
    </div>
  );
}
