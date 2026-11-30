"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";
import { Check, ArrowLeft, TrendingUp } from "@/components/icons";
import {
  getSyncCode,
  setSyncCode,
  randomSyncCode,
  downloadSnapshot,
  uploadSnapshot,
  createClass,
  joinClass,
  myClasses,
  classReport,
  type ClassInfo,
  type ClassReport,
} from "@/lib/cloudSync";
import { useProgressStore } from "@/store/progress";
import { validateBackup } from "@cstf/core/backup";

/**
 * 云端同步（可选功能）—— 与安卓端的「导出/导入存档」同目标，但多端自动中转。
 * 完全离线优先：没有同步码、网络不可达时，页面照常可用，学习不受影响。
 */
export function CloudSyncCard() {
  const toast = useToast();
  const exportBackup = useProgressStore(s => s.exportBackup);
  const importBackup = useProgressStore(s => s.importBackup);

  const [code, setCode] = useState("");
  const [remoteAt, setRemoteAt] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [report, setReport] = useState<ClassReport | null>(null);

  useEffect(() => {
    setCode(getSyncCode());
  }, []);

  const refreshClasses = useCallback(async (c: string) => {
    if (!c || c.length < 6) return;
    try {
      const res = await myClasses(c);
      setClasses(res.classes);
    } catch {
      setClasses([]);
    }
  }, []);

  const saveCode = useCallback((value: string) => {
    setCode(value);
    setSyncCode(value);
    if (value.length >= 6) void refreshClasses(value);
    else { setClasses([]); setRemoteAt(null); }
  }, [refreshClasses]);

  const doUpload = useCallback(async () => {
    if (code.length < 6) { toast.error("请先设置同步码"); return; }
    setBusy("upload");
    try {
      const envelope = exportBackup();
      const res = await uploadSnapshot(code, envelope, remoteAt ?? 0);
      setRemoteAt(res.updatedAt);
      toast.success("已上传到云端，其它设备用同一同步码即可下载", 3200);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "上传失败";
      toast.error(msg.includes("其它设备") ? msg : `上传失败：${msg}`, 3600);
    } finally { setBusy(""); }
  }, [code, remoteAt, exportBackup, toast]);

  const doDownload = useCallback(async () => {
    if (code.length < 6) { toast.error("请先设置同步码"); return; }
    setBusy("download");
    try {
      const snap = await downloadSnapshot(code);
      const result = validateBackup(snap.envelope);
      if (!result.ok || !result.data) {
        throw new Error(result.errors[0] ?? "云端存档格式不正确");
      }
      importBackup(result.data);
      setRemoteAt(snap.updatedAt);
      playSfx("unlock");
      toast.success("云端存档已导入，页面即将刷新", 2600);
      window.setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "下载失败";
      toast.error(`下载失败：${msg}`, 3600);
    } finally { setBusy(""); }
  }, [code, importBackup, toast]);

  const doCreateClass = useCallback(async () => {
    if (code.length < 6) { toast.error("请先设置同步码"); return; }
    setBusy("class");
    try {
      const res = await createClass(code, "我的班级");
      await refreshClasses(code);
      toast.success(`班级已创建，班级码 ${res.joinCode}，发给同学即可加入`, 4200);
    } catch (e) {
      toast.error(`建班失败：${e instanceof Error ? e.message : "请重试"}`);
    } finally { setBusy(""); }
  }, [code, refreshClasses, toast]);

  const doJoinClass = useCallback(async () => {
    if (code.length < 6 || joinCode.trim().length !== 6) {
      toast.error("请先填同步码和 6 位班级码");
      return;
    }
    setBusy("join");
    try {
      await joinClass(code, joinCode.trim().toUpperCase());
      setJoinCode("");
      await refreshClasses(code);
      toast.success("已加入班级", 2800);
    } catch (e) {
      toast.error(`加入失败：${e instanceof Error ? e.message : "请检查班级码"}`);
    } finally { setBusy(""); }
  }, [code, joinCode, refreshClasses, toast]);

  const doReport = useCallback(async (jc: string) => {
    setBusy("report");
    try {
      setReport(await classReport(jc));
    } catch (e) {
      toast.error(`报告加载失败：${e instanceof Error ? e.message : "请重试"}`);
    } finally { setBusy(""); }
  }, [toast]);

  return (
    <section
      className="bg-white rounded-3xl border-2 border-bg-softer p-5 mb-6 lg:mb-0"
      style={{ boxShadow: "0 4px 0 0 var(--shadow-card-color)" }}
      aria-label="云端同步"
    >
      <div className="flex items-center justify-between mb-1 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TrendingUp className="w-5 h-5 text-secondary shrink-0" />
          <div className="text-base font-extrabold text-ink truncate">云端同步 · 班级报告</div>
        </div>
        <span className="text-[10px] text-ink-softer uppercase tracking-wider shrink-0">可选</span>
      </div>
      <div className="text-xs text-ink-light mb-3">
        设一个同步码，多台设备接着学；老师建班后可看班级整体进度。不用也完全不影响离线学习
      </div>

      <label className="block text-[11px] font-extrabold text-ink-light mb-1.5" htmlFor="sync-code">
        同步码（自己设，别告诉别人；服务端只存哈希）
      </label>
      <div className="flex gap-2 mb-3">
        <input
          id="sync-code"
          value={code}
          onChange={e => saveCode(e.target.value)}
          placeholder="至少 6 位字母数字"
          className="flex-1 min-w-0 h-10 px-3 rounded-2xl border-2 border-bg-softer bg-bg-soft/40 text-sm text-ink outline-none focus:border-primary transition-colors"
        />
        <button
          type="button"
          disabled={!!busy}
          onClick={() => saveCode(randomSyncCode())}
          className="h-10 px-3 rounded-2xl text-xs font-extrabold border-2 border-bg-softer bg-white text-ink-light hover:border-primary/40 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          随机生成
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          disabled={!!busy || code.length < 6}
          onClick={() => void doUpload()}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-primary text-white border-primary hover:bg-primary/90 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 3px 0 0 #58A700" }}
        >
          {busy === "upload" ? "上传中…" : "上传进度"}
        </button>
        <button
          type="button"
          disabled={!!busy || code.length < 6}
          onClick={() => void doDownload()}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          <ArrowLeft className="w-4 h-4 rotate-90" />
          {busy === "download" ? "下载中…" : "下载进度"}
        </button>
        {remoteAt && (
          <span className="inline-flex items-center gap-1 text-[11px] text-ink-softer self-center">
            <Check className="w-3.5 h-3.5 text-primary" />
            云端更新于 {new Date(remoteAt).toLocaleString("zh-CN")}
          </span>
        )}
      </div>

      <div className="border-t-2 border-bg-softer pt-3 mt-3">
        <div className="text-xs font-extrabold text-ink mb-2">班级</div>
        <div className="flex flex-wrap gap-2 mb-2">
          <button
            type="button"
            disabled={!!busy || code.length < 6}
            onClick={() => void doCreateClass()}
            className="h-9 px-3 rounded-2xl text-xs font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
            style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
          >
            {busy === "class" ? "创建中…" : "创建班级"}
          </button>
          <input
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="输入 6 位班级码"
            className="h-9 w-36 px-3 rounded-2xl border-2 border-bg-softer bg-bg-soft/40 text-xs text-ink outline-none focus:border-primary transition-colors"
          />
          <button
            type="button"
            disabled={!!busy || joinCode.length !== 6 || code.length < 6}
            onClick={() => void doJoinClass()}
            className="h-9 px-3 rounded-2xl text-xs font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
            style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
          >
            {busy === "join" ? "加入中…" : "加入班级"}
          </button>
        </div>

        {classes.length > 0 && (
          <div className="space-y-2 mt-2">
            {classes.map(c => (
              <div
                key={c.joinCode}
                className="flex items-center gap-2 rounded-2xl bg-bg-soft border-2 border-bg-softer px-3 py-2"
              >
                <span className="text-xs font-extrabold text-ink tabular-nums">{c.joinCode}</span>
                {c.isTeacher && (
                  <span className="text-[10px] font-extrabold text-secondary bg-secondary/10 rounded-full px-2">老师</span>
                )}
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => void doReport(c.joinCode)}
                  className="ml-auto text-[11px] font-extrabold text-primary hover:underline disabled:opacity-50"
                >
                  {busy === "report" ? "加载中…" : "查看报告"}
                </button>
              </div>
            ))}
          </div>
        )}

        {report && (
          <div className="mt-3 rounded-2xl bg-secondary/5 border-2 border-secondary/25 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-ink">班级报告 · {report.joinCode}</span>
              <button
                type="button"
                onClick={() => setReport(null)}
                className="text-[10px] text-ink-softer hover:text-ink transition-colors"
              >
                收起
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <ReportCell label="已同步人数" value={`${report.syncedCount} / ${report.memberCount}`} />
              <ReportCell label="平均经验" value={String(report.averageXp)} />
              <ReportCell label="完成课程" value={String(report.totalLessons)} />
              <ReportCell label="累计星星" value={String(report.totalStars)} />
            </div>
            <div className="text-[10px] text-ink-softer mt-2 text-center">
              只显示聚合统计，不公开任何同学的存档明细
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ReportCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white border border-bg-softer py-2">
      <div className="text-base font-extrabold text-ink tabular-nums">{value}</div>
      <div className="text-[10px] text-ink-softer mt-0.5">{label}</div>
    </div>
  );
}
