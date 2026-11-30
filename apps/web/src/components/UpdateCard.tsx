"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";
import { Rocket, Check, ArrowLeft } from "@/components/icons";
import {
  checkForUpdate,
  APP_VERSION,
  RELEASES_PAGE,
  type UpdateInfo,
} from "@/lib/update";

/** 检查更新（Web / 桌面 / iOS）：与安卓端 UpdateManager 同等功能 */
export function UpdateCard() {
  const toast = useToast();
  const [result, setResult] = useState<UpdateInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    playSfx("tap");
    try {
      const info = await checkForUpdate();
      setResult(info);
      playSfx(info.hasUpdate ? "unlock" : "tap");
      toast.info(
        info.hasUpdate ? `发现新版本 ${info.tag}` : `当前版本 ${APP_VERSION} 已是最新`,
        3200,
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "检查更新失败";
      setError(message);
      toast.error(message, 3200);
    } finally {
      setBusy(false);
    }
  }, [busy, toast]);

  return (
    <section
      className="bg-white rounded-3xl border-2 border-bg-softer p-5 mb-6 lg:mb-0"
      style={{ boxShadow: "0 4px 0 0 var(--shadow-card-color)" }}
      aria-label="检查更新"
    >
      <div className="flex items-center justify-between mb-1 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Rocket className="w-5 h-5 text-secondary shrink-0" />
          <div className="text-base font-extrabold text-ink truncate">检查更新</div>
        </div>
        <span className="text-[10px] text-ink-softer uppercase tracking-wider shrink-0">
          当前 v{APP_VERSION}
        </span>
      </div>
      <div className="text-xs text-ink-light mb-3">
        网页版刷新后自动更新；桌面与手机端请下载新安装包
      </div>

      {result && (
        <div
          className={`rounded-2xl border-2 px-3.5 py-2.5 mb-3 ${
            result.hasUpdate
              ? "bg-secondary/5 border-secondary/30"
              : "bg-bg-soft border-bg-softer"
          }`}
        >
          <div className="flex items-center gap-2 text-xs">
            {result.hasUpdate ? (
              <>
                <ArrowLeft className="w-4 h-4 text-secondary -rotate-45 shrink-0" />
                <span className="font-extrabold text-ink">发现新版本 {result.tag}</span>
                <span className="text-ink-softer ml-auto shrink-0 tabular-nums">
                  {result.publishedAt
                    ? new Date(result.publishedAt).toLocaleDateString("zh-CN")
                    : ""}
                </span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-primary shrink-0" />
                <span className="font-extrabold text-ink">已是最新版本</span>
              </>
            )}
          </div>
          {result.hasUpdate && result.notes && (
            <p className="text-[11px] text-ink-light mt-2 leading-relaxed whitespace-pre-line line-clamp-4">
              {result.notes}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="mb-3 text-xs text-danger leading-relaxed">{error}</div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void check()}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-primary text-white border-primary hover:bg-primary/90 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 3px 0 0 #58A700" }}
        >
          {busy ? "检查中…" : "检查更新"}
        </button>
        <a
          href={RELEASES_PAGE}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => playSfx("tap")}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          全部版本
        </a>
      </div>
    </section>
  );
}
