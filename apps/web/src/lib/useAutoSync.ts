"use client";

import { useEffect, useRef, useState } from "react";
import { useProgressStore } from "@/store/progress";
import {
  getAuthState,
  getSyncCode,
  uploadSnapshot,
  downloadSnapshot,
  type CloudUser,
} from "@/lib/cloudSync";

/**
 * 自动云同步：学习进度 / 积分（XP、宝石、连胜、课程、错题本等）任一变动时，
 * 防抖 2 秒后自动上传。仅在「已开启自动同步 + 有身份（GitHub 登录或同步码）」时工作。
 * 离线或接口失败静默降级，绝不阻塞学习流程。
 */
export type AutoSyncState = {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
  status: "idle" | "syncing" | "saved" | "error" | "off";
  lastSavedAt: number | null;
  user: CloudUser | null;
  syncNow: () => Promise<void>;
};

export function useAutoSync(): AutoSyncState {
  const [enabled, setEnabledState] = useState(false);
  const [status, setStatus] = useState<AutoSyncState["status"]>("off");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [user, setUser] = useState<CloudUser | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncingRef = useRef(false);
  const remoteAtRef = useRef(0);

  // 恢复用户上次的开关偏好 + 检测 GitHub 登录态
  useEffect(() => {
    let alive = true;
    try {
      setEnabledState(localStorage.getItem("csf-autosync") === "1");
    } catch { /* 忽略 */ }
    void getAuthState()
      .then(s => { if (alive) setUser(s.loggedIn ? s.user : null); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // 身份切换时云端时间戳失效，重置避免拿旧 updatedAt 触发乐观锁 409
  useEffect(() => { remoteAtRef.current = 0; }, [user?.login]);

  const setEnabled = (v: boolean) => {
    setEnabledState(v);
    try { localStorage.setItem("csf-autosync", v ? "1" : "0"); } catch { /* 忽略 */ }
    setStatus(v ? "idle" : "off");
  };

  const syncNow = async (): Promise<void> => {
    const code = getSyncCode();
    if (!user && code.length < 6) {
      if (enabled) setStatus("error");
      return;
    }
    if (syncingRef.current) return;
    syncingRef.current = true;
    setStatus("syncing");
    try {
      const envelope = useProgressStore.getState().exportBackup();
      // 首次同步时先探测云端时间戳，避免用 expected=0 覆盖别的设备
      if (remoteAtRef.current === 0) {
        try {
          const remote = await downloadSnapshot(code);
          remoteAtRef.current = remote.updatedAt;
        } catch {
          remoteAtRef.current = 0; // 云端还没存档
        }
      }
      const res = await uploadSnapshot(code, envelope, remoteAtRef.current);
      remoteAtRef.current = res.updatedAt;
      setLastSavedAt(res.updatedAt);
      setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      syncingRef.current = false;
    }
  };

  // 监听 store 变化：任一字段变动都会触发（进度/积分/设置/皮肤等）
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, user]);

  return { enabled, setEnabled, status, lastSavedAt, user, syncNow };
}
