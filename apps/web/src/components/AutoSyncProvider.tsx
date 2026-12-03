"use client";

/**
 * 自动云同步 —— 全局常驻 Provider。
 *
 * 关键修复：旧的 useAutoSync 只在「我的」页的 CloudSyncCard 里调用，
 * 用户在学习页答题时该组件已卸载 → store 订阅消失 → 自动同步根本不工作。
 * 现在提升到 layout 级常驻，任何页面改动进度都会触发同步。
 *
 * 其它修复：
 *  - 身份（GitHub 登录 / 同步码）变化时刷新并重置云端时间戳，避免乐观锁 409
 *  - generation 机制防止慢请求覆盖新状态
 *  - 手动上传前先探测云端 updatedAt，避免 expected=0 静默覆盖别的设备
 *  - 网络失败自动重试 1 次
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useProgressStore } from "@/store/progress";
import {
  getAuthState,
  getSyncCode,
  uploadSnapshot,
  downloadSnapshot,
  type CloudUser,
} from "@/lib/cloudSync";

export type AutoSyncState = {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  status: "idle" | "syncing" | "saved" | "error" | "off";
  lastSavedAt: number | null;
  user: CloudUser | null;
  /** 手动/自动上传；force=true 时跳过「内容未变」判断 */
  syncNow: (force?: boolean) => Promise<void>;
  /** 身份变更后由 CloudSyncCard 调用，刷新身份并重置时间戳 */
  refreshIdentity: () => Promise<void>;
};

const Ctx = createContext<AutoSyncState | null>(null);

export function useAutoSync(): AutoSyncState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAutoSync 必须在 AutoSyncProvider 内使用");
  return v;
}

function identityKey(loggedIn: boolean, login: string | undefined, code: string): string {
  return loggedIn ? `gh:${login ?? ""}` : code.length >= 6 ? `code:${code}` : "";
}

export function AutoSyncProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(false);
  const [status, setStatus] = useState<AutoSyncState["status"]>("off");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [user, setUser] = useState<CloudUser | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncingRef = useRef(false);
  const remoteAtRef = useRef(0);
  const identityRef = useRef("");
  const generationRef = useRef(0);
  const lastFingerprintRef = useRef("");
  const mountedRef = useRef(true);

  const refreshIdentity = useCallback(async () => {
    let loggedIn = false;
    let u: CloudUser | null = null;
    try {
      const s = await getAuthState();
      loggedIn = !!s.loggedIn;
      u = loggedIn ? s.user : null;
    } catch { /* 离线：按同步码身份处理 */ }
    if (!mountedRef.current) return;
    setUser(u);
    const next = identityKey(loggedIn, u?.login ?? undefined, getSyncCode());
    if (next !== identityRef.current) {
      identityRef.current = next;
      // 身份变了：云端时间戳与内容指纹都失效，必须重新探测
      remoteAtRef.current = 0;
      lastFingerprintRef.current = "";
    }
  }, []);

  // 恢复开关偏好 + 首次识别身份 + 监听跨标签页/卡片身份变更
  useEffect(() => {
    mountedRef.current = true;
    try { setEnabledState(localStorage.getItem("csf-autosync") === "1"); } catch { /* 忽略 */ }
    void refreshIdentity();
    const onStorage = () => { void refreshIdentity(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("csf-identity-changed", onStorage);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("csf-identity-changed", onStorage);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [refreshIdentity]);

  const setEnabled = useCallback((v: boolean) => {
    setEnabledState(v);
    try { localStorage.setItem("csf-autosync", v ? "1" : "0"); } catch { /* 忽略 */ }
    setStatus(v ? "idle" : "off");
  }, []);

  const syncNow = useCallback(async (force = false) => {
    if (syncingRef.current) return;
    // 每次同步前确认身份（登录/退出/改码后即使卡片没刷新也能用对身份）
    await refreshIdentity();
    if (!mountedRef.current) return;
    if (!identityRef.current) {
      if (enabled) setStatus("error");
      return;
    }
    // 内容未变就跳过（避免设置类字段变化引发无意义上传）
    const fingerprint = JSON.stringify(useProgressStore.getState().exportBackup().data);
    if (!force && fingerprint === lastFingerprintRef.current) return;

    const gen = ++generationRef.current;
    syncingRef.current = true;
    setStatus("syncing");
    try {
      const envelope = useProgressStore.getState().exportBackup();
      const code = getSyncCode();
      // 总是先探测云端时间戳：remoteAt=0 时直接上传会静默覆盖别的设备
      if (remoteAtRef.current === 0) {
        try {
          const remote = await downloadSnapshot(code);
          if (gen !== generationRef.current) return;
          remoteAtRef.current = remote.updatedAt;
        } catch {
          remoteAtRef.current = 0; // 云端还没有存档
        }
      }
      if (gen !== generationRef.current) return;
      const doPost = () => uploadSnapshot(code, envelope, remoteAtRef.current);
      let res: Awaited<ReturnType<typeof doPost>>;
      try {
        res = await doPost();
      } catch (e) {
        // 网络抖动重试 1 次；409 冲突不重试（需要用户先下载）
        const msg = e instanceof Error ? e.message : "";
        if (msg.includes("409") || msg.includes("冲突")) throw e;
        res = await doPost();
      }
      if (gen !== generationRef.current) return;
      remoteAtRef.current = res.updatedAt;
      lastFingerprintRef.current = fingerprint;
      setLastSavedAt(res.updatedAt);
      setStatus("saved");
    } catch {
      if (gen === generationRef.current) setStatus("error");
    } finally {
      syncingRef.current = false;
    }
  }, [enabled, refreshIdentity]);

  // 监听 store 变化：任一字段变动防抖 2 秒后上传（全局常驻，学习页也生效）
  useEffect(() => {
    if (!enabled) return;
    const unsub = useProgressStore.subscribe(() => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void syncNow(), 2000);
    });
    return () => {
      unsub();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, syncNow]);

  const value = useMemo<AutoSyncState>(() => ({
    enabled, setEnabled, status, lastSavedAt, user, syncNow, refreshIdentity,
  }), [enabled, setEnabled, status, lastSavedAt, user, syncNow, refreshIdentity]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
