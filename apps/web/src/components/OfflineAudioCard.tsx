"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";
import { CloudOff, Check, Trash, ArrowLeft } from "@/components/icons";
import {
  installOfflineAudio,
  clearOfflineAudio,
  countCachedAudio,
  getOfflineAudioMeta,
  RELEASES_PAGE,
  type InstallProgress,
  type OfflineAudioMeta,
} from "@/lib/offlineAudio";

/** 离线语音包（Web / 桌面 / iOS）：与安卓端「下载离线语音包」同等功能 */
export function OfflineAudioCard() {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<OfflineAudioMeta | null>(null);
  const [progress, setProgress] = useState<InstallProgress | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const saved = getOfflineAudioMeta();
      if (!saved) return;
      try {
        // 「清理离线缓存」或 SW 版本升级换缓存名都会让音频丢失，
        // 此时元数据不能继续显示「已安装」，否则用户以为断网可用。
        const cached = await countCachedAudio();
        if (cached < Math.max(1, Math.floor(saved.count * 0.8))) {
          await clearOfflineAudio();
          if (alive) setMeta(null);
          return;
        }
      } catch {
        /* 统计失败时按元数据展示，不误删 */
      }
      if (alive) setMeta(saved);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const runInstall = useCallback(
    async (source: Parameters<typeof installOfflineAudio>[0]) => {
      if (busy) return;
      setBusy(true);
      setError("");
      setProgress({ phase: "resolving", percent: 0, message: "正在查询最新语音包…" });
      try {
        const result = await installOfflineAudio(source, setProgress);
        setMeta(result);
        playSfx("unlock");
        toast.success(`离线语音安装完成：${result.count} 段音频`, 3400);
      } catch (e) {
        const message = e instanceof Error ? e.message : "安装失败，请重试";
        setError(message);
        playSfx("tap");
        toast.error(message, 3600);
      } finally {
        setBusy(false);
        setProgress(null);
      }
    },
    [busy, toast],
  );

  const handleRemove = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const removed = await clearOfflineAudio();
      setMeta(null);
      setError("");
      playSfx("tap");
      toast.success(`已卸载 ${removed} 段离线语音，学习进度未受影响`, 3200);
    } catch {
      toast.error("卸载失败，请重试");
    } finally {
      setBusy(false);
    }
  }, [busy, toast]);

  const mb = meta ? (meta.bytes / (1024 * 1024)).toFixed(1) : "0";

  return (
    <section
      className="bg-white rounded-3xl border-2 border-bg-softer p-5 mb-6 lg:mb-0"
      style={{ boxShadow: "0 4px 0 0 var(--shadow-card-color)" }}
      aria-label="离线语音包"
    >
      <div className="flex items-center justify-between mb-1 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CloudOff className="w-5 h-5 text-primary shrink-0" />
          <div className="text-base font-extrabold text-ink truncate">离线语音包</div>
        </div>
        <span className="text-[10px] text-ink-softer uppercase tracking-wider shrink-0">
          没网也能听
        </span>
      </div>
      <div className="text-xs text-ink-light mb-3">
        下载真人朗读音频装进本机，断网时也能听发音 · 不消耗流量，不影响学习进度
      </div>

      <div className="rounded-2xl bg-bg-soft border-2 border-bg-softer px-3.5 py-2.5 mb-3">
        {meta ? (
          <div className="flex items-center gap-2 text-xs">
            <Check className="w-4 h-4 text-primary shrink-0" />
            <span className="text-ink font-extrabold">
              已安装 {meta.count} 段 · {mb} MB
            </span>
            <span className="text-ink-softer ml-auto shrink-0">
              {meta.tag && meta.tag !== "local-file" ? meta.tag : "本地导入"}
            </span>
          </div>
        ) : (
          <div className="text-xs text-ink-light">尚未安装，朗读时需要联网加载音频</div>
        )}
      </div>

      {busy && progress && (
        <div className="mb-3" role="status" aria-live="polite">
          <div className="flex items-center justify-between text-[11px] text-ink-light mb-1.5">
            <span>{progress.message}</span>
            <span className="tabular-nums font-extrabold text-primary">{progress.percent}%</span>
          </div>
          <div className="h-2 rounded-full bg-bg-soft overflow-hidden border border-bg-softer">
            <div
              className="h-full bg-primary rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="mb-3 text-xs text-danger leading-relaxed">
          {error} ·{" "}
          <a
            href={RELEASES_PAGE}
            target="_blank"
            rel="noopener noreferrer"
            className="font-extrabold underline underline-offset-2 hover:text-danger/80 transition-colors"
          >
            手动下载语音包
          </a>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            playSfx("tap");
            void runInstall({ kind: "network" });
          }}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-primary text-white border-primary hover:bg-primary-dark transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 3px 0 0 #58A700" }}
        >
          {busy ? "安装中…" : meta ? "重新下载" : "下载并安装"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            playSfx("tap");
            fileRef.current?.click();
          }}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          <ArrowLeft className="w-4 h-4 rotate-180" />
          从本地文件安装
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void runInstall({ kind: "file", file });
          }}
        />
        {meta && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRemove()}
            className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-white text-danger border-danger/30 hover:border-danger transition-colors disabled:opacity-50"
            style={{ boxShadow: "0 2px 0 0 #ffd5d5" }}
          >
            <Trash className="w-4 h-4" />
            卸载
          </button>
        )}
      </div>
    </section>
  );
}
