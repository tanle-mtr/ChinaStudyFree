"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { playSfx } from "@/lib/sfx";
import { Check, ArrowLeft, TrendingUp, User } from "@/components/icons";
import {
  getSyncCode,
  setSyncCode,
  randomSyncCode,
  getAuthState,
  beginGithubLogin,
  logoutGithub,
  bindSyncCode,
  downloadSnapshot,
  uploadSnapshot,
  createClass,
  joinClass,
  myClasses,
  classReport,
  type AuthState,
  type ClassInfo,
  type ClassReport,
} from "@/lib/cloudSync";
import { useAutoSync } from "@/components/AutoSyncProvider";
import { useProgressStore } from "@/store/progress";
import { validateBackup } from "@cstf/core/backup";

/** 云端同步 + GitHub 登录 + 班级报告（全部可选，离线优先） */
export function CloudSyncCard() {
  const toast = useToast();
  const exportBackup = useProgressStore(s => s.exportBackup);
  const importBackup = useProgressStore(s => s.importBackup);
  const auto = useAutoSync();

  const [auth, setAuth] = useState<AuthState | null>(null);
  const [code, setCode] = useState("");
  const [remoteAt, setRemoteAt] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [report, setReport] = useState<ClassReport | null>(null);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    setCode(getSyncCode());
    void getAuthState().then(setAuth).catch(() => setAuth(null));
    // 登录后回调带 ?login=ok / ?login=error，给出明确反馈
    const params = new URLSearchParams(window.location.search);
    if (params.get("login") === "ok") {
      // 关键：回调后必须重新拉登录态，否则卡片一直显示「未登录」，
      // 自动同步 hook 也不会识别到 GitHub 身份。
      void getAuthState()
        .then(s => {
          setAuth(s);
          window.dispatchEvent(new Event("csf-identity-changed"));
          void auto.refreshIdentity();
        })
        .catch(() => setAuth(null));
      toast.success("GitHub 登录成功，进度将自动同步", 3600);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (params.get("login") === "error") {
      toast.error(`GitHub 登录失败：${params.get("reason") ?? "请重试"}`, 5000);
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [toast]);

  const refreshClasses = useCallback(async (c: string) => {
    try {
      const res = await myClasses(c);
      setClasses(res.classes);
    } catch { setClasses([]); }
  }, []);

  // 同步码输入防抖：避免每按一个键就请求班级列表 + 触发绑定迁移
  const codeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveCode = useCallback((value: string) => {
    setCode(value);
    setSyncCode(value);
    // 身份变化立即通知常驻自动同步（重置云端时间戳，避免乐观锁冲突）
    window.dispatchEvent(new Event("csf-identity-changed"));
    void auto.refreshIdentity();
    if (codeTimerRef.current) clearTimeout(codeTimerRef.current);
    codeTimerRef.current = setTimeout(() => {
      if (value.length >= 6) {
        void refreshClasses(value);
        if (auth?.loggedIn) {
          void bindSyncCode(value).then(res => {
            if (res.migrated) toast.success("已把该同步码的云端存档迁移到 GitHub 账号", 3200);
          }).catch(() => {});
        }
      } else { setClasses([]); setRemoteAt(null); }
    }, 600);
  }, [auth?.loggedIn, refreshClasses, toast, auto]);

  const doUpload = useCallback(async () => {
    if (!auth?.loggedIn && code.length < 6) { toast.error("请先登录 GitHub 或设置同步码"); return; }
    setBusy("upload");
    try {
      const envelope = exportBackup();
      // 未探测过云端时间戳时先探测，避免 expected=0 静默覆盖其它设备的存档
      let expected = remoteAt;
      if (expected === null) {
        try { expected = (await downloadSnapshot(code)).updatedAt; }
        catch { expected = 0; } // 云端还没有存档
      }
      const res = await uploadSnapshot(code, envelope, expected);
      setRemoteAt(res.updatedAt);
      toast.success(`已上传（${res.identity === "github" ? "GitHub 账号" : "同步码"}）`, 3000);
    } catch (e) {
      toast.error(`上传失败：${e instanceof Error ? e.message : "请重试"}`, 3600);
    } finally { setBusy(""); }
  }, [auth?.loggedIn, code, remoteAt, exportBackup, toast]);

  const doDownload = useCallback(async () => {
    if (!auth?.loggedIn && code.length < 6) { toast.error("请先登录 GitHub 或设置同步码"); return; }
    setBusy("download");
    try {
      const snap = await downloadSnapshot(code);
      const result = validateBackup(snap.envelope);
      if (!result.ok || !result.data) throw new Error(result.errors[0] ?? "云端存档格式不正确");
      importBackup(result.data);
      playSfx("unlock");
      toast.success("云端存档已导入，页面即将刷新", 2600);
      window.setTimeout(() => window.location.reload(), 700);
    } catch (e) {
      toast.error(`下载失败：${e instanceof Error ? e.message : "请重试"}`, 3600);
    } finally { setBusy(""); }
  }, [auth?.loggedIn, code, importBackup, toast]);

  const doLogin = useCallback(async () => {
    if (!auth?.githubConfigured) {
      toast.error("后端尚未配置 GitHub OAuth App，请先按文档创建并填写 Client ID / Secret", 5000);
      return;
    }
    try { await beginGithubLogin(); } catch (e) {
      toast.error(`跳转授权失败：${e instanceof Error ? e.message : "请重试"}`);
    }
  }, [auth?.githubConfigured, toast]);

  const doLogout = useCallback(async () => {
    await logoutGithub().catch(() => {});
    setAuth({ loggedIn: false, user: null, githubConfigured: auth?.githubConfigured ?? false });
    window.dispatchEvent(new Event("csf-identity-changed"));
    void auto.refreshIdentity();
    toast.success("已退出 GitHub 登录");
  }, [auth?.githubConfigured, toast, auto]);

  const doCreateClass = useCallback(async () => {
    if (!auth?.loggedIn && code.length < 6) { toast.error("请先登录或设置同步码"); return; }
    setBusy("class");
    try {
      const res = await createClass(code, "我的班级");
      await refreshClasses(code);
      toast.success(`班级已创建，班级码 ${res.joinCode}，发给同学即可加入`, 4200);
    } catch (e) {
      toast.error(`建班失败：${e instanceof Error ? e.message : "请重试"}`);
    } finally { setBusy(""); }
  }, [auth?.loggedIn, code, refreshClasses, toast]);

  const doJoinClass = useCallback(async () => {
    if ((!auth?.loggedIn && code.length < 6) || joinCode.trim().length !== 6) {
      toast.error("请先登录/设同步码并填 6 位班级码");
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
  }, [auth?.loggedIn, code, joinCode, refreshClasses, toast]);

  const doReport = useCallback(async (jc: string) => {
    setBusy("report");
    try { setReport(await classReport(jc)); }
    catch (e) { toast.error(`报告加载失败：${e instanceof Error ? e.message : "请重试"}`); }
    finally { setBusy(""); }
  }, [toast]);

  const identityLabel = auth?.loggedIn
    ? `GitHub · ${auth.user?.login ?? ""}`
    : code.length >= 6 ? "同步码" : "未登录";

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
        登录 GitHub 后换设备进度自动回来；老师建班可看整体进度。不用也完全不影响离线学习
      </div>

      {/* 身份区 —— 授权登录是主路径，一键完成，不用手输任何 token */}
      <div className="rounded-2xl bg-bg-soft border-2 border-bg-softer px-3.5 py-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <User className="w-4 h-4 text-ink-light shrink-0" />
          <span className="text-xs font-extrabold text-ink">当前身份：{identityLabel}</span>
          {auth?.loggedIn && (
            <button
              type="button"
              onClick={() => void doLogout()}
              className="ml-auto text-[11px] font-extrabold text-ink-light hover:text-danger transition-colors"
            >
              退出登录
            </button>
          )}
        </div>
        {!auth?.loggedIn && (
          <>
            <button
              type="button"
              disabled={!!busy || !auth?.githubConfigured}
              onClick={() => void doLogin()}
              className="mt-2.5 w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-extrabold border-2 border-primary bg-primary text-white hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ boxShadow: "0 3px 0 0 #58A700" }}
            >
              <User className="w-4 h-4" />
              一键用 GitHub 授权登录
            </button>
            <div className="text-[10px] text-ink-softer mt-1.5 leading-relaxed text-center">
              授权后换设备自动同步进度，无需记任何码
            </div>
            {auth && !auth.githubConfigured && (
              <div className="text-[10px] text-ink-softer mt-1 leading-relaxed">
                后端 GitHub OAuth 未配置，可展开下方「同步码」备用；配置方法见 README 第 8.0 节
              </div>
            )}
          </>
        )}
      </div>

      {/* 自动同步开关 */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-ink">进度/积分变动时自动同步</div>
          <div className="text-[10px] text-ink-softer mt-0.5">
            {auto.status === "saved" && auto.lastSavedAt
              ? `已于 ${new Date(auto.lastSavedAt).toLocaleTimeString("zh-CN")} 保存`
              : auto.status === "syncing" ? "正在同步…"
              : auto.status === "error" ? "上次同步失败，稍后自动重试"
              : "开启后每 2 秒防抖上传，不影响学习"}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={auto.enabled}
          onClick={() => { playSfx("tap"); auto.setEnabled(!auto.enabled); }}
          className={`shrink-0 w-12 h-7 rounded-full border-2 transition-colors ${
            auto.enabled ? "bg-primary border-primary" : "bg-bg-soft border-bg-softer"
          }`}
          style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white transition-transform ${
              auto.enabled ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {auto.enabled && (
        <div className="mb-3">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void auto.syncNow()}
            className="h-9 px-3 rounded-2xl text-xs font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
            style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
          >
            立即同步
          </button>
        </div>
      )}

      {/* 同步码：备用方案，默认折叠，避免误以为必须手输 token */}
      <button
        type="button"
        onClick={() => setShowCode(v => !v)}
        className="w-full flex items-center justify-between text-[11px] font-extrabold text-ink-light mb-2 hover:text-primary transition-colors"
        aria-expanded={showCode}
      >
        <span>{showCode ? "▾" : "▸"} 同步码（无 GitHub 账号时的备用方式，服务端只存哈希）</span>
        {code.length >= 6 && <span className="text-primary">已设置</span>}
      </button>
      {showCode && (
        <div className="flex gap-2 mb-3">
          <input
            id="sync-code"
            value={code}
            onChange={e => saveCode(e.target.value)}
            placeholder="6-64 位字母数字或 _ -"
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
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        <button
          type="button"
          disabled={!!busy || (!auth?.loggedIn && code.length < 6)}
          onClick={() => void doUpload()}
          className="h-10 px-4 inline-flex items-center gap-1.5 rounded-2xl text-sm font-extrabold border-2 bg-primary text-white border-primary hover:bg-primary/90 transition-colors disabled:opacity-50"
          style={{ boxShadow: "0 3px 0 0 #58A700" }}
        >
          {busy === "upload" ? "上传中…" : "上传进度"}
        </button>
        <button
          type="button"
          disabled={!!busy || (!auth?.loggedIn && code.length < 6)}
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

      {/* 班级区 */}
      <div className="border-t-2 border-bg-softer pt-3 mt-3">
        <div className="text-xs font-extrabold text-ink mb-2">班级绑定与报告</div>
        <div className="flex flex-wrap gap-2 mb-2">
          <button
            type="button"
            disabled={!!busy || (!auth?.loggedIn && code.length < 6)}
            onClick={() => void doCreateClass()}
            className="h-9 px-3 rounded-2xl text-xs font-extrabold border-2 bg-white text-ink-light border-bg-softer hover:border-primary/40 transition-colors disabled:opacity-50"
            style={{ boxShadow: "0 2px 0 0 var(--shadow-card-color)" }}
          >
            {busy === "class" ? "创建中…" : "创建班级"}
          </button>
          <input
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="6 位班级码"
            className="h-9 w-32 px-3 rounded-2xl border-2 border-bg-softer bg-bg-soft/40 text-xs text-ink outline-none focus:border-primary transition-colors"
          />
          <button
            type="button"
            disabled={!!busy || joinCode.length !== 6 || (!auth?.loggedIn && code.length < 6)}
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
              <div key={c.joinCode} className="flex items-center gap-2 rounded-2xl bg-bg-soft border-2 border-bg-softer px-3 py-2">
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
              <button type="button" onClick={() => setReport(null)} className="text-[10px] text-ink-softer hover:text-ink transition-colors">收起</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <ReportCell label="已同步人数" value={`${report.syncedCount} / ${report.memberCount}`} />
              <ReportCell label="平均经验" value={String(report.averageXp)} />
              <ReportCell label="完成课程" value={String(report.totalLessons)} />
              <ReportCell label="累计星星" value={String(report.totalStars)} />
            </div>
            <div className="text-[10px] text-ink-softer mt-2 text-center">只显示聚合统计，不公开任何同学的存档明细</div>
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
