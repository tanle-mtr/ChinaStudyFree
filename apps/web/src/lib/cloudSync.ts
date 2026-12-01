"use client";

/**
 * cloudSync.ts —— 云端存档同步客户端（离线优先）
 *
 * 两种身份（服务端统一映射为 identity_hash）：
 *   1. GitHub 登录（推荐）：Worker 签发 HttpOnly cookie，浏览器自动带上，换设备登录即同步；
 *   2. 匿名同步码：用户自设，服务端只存 SHA-256，兼容无 GitHub 账号的场景。
 *
 * 所有请求失败只返回错误文案，不抛到 UI 之外；无网络时 App 照常学习。
 * API 地址用同站域名 api.tanle.cc.cd（与 App/文档站同 eTLD+1，cookie 才能跨子域携带）。
 */

import type { BackupEnvelope } from "@cstf/core/backup";

const CODE_KEY = "csf-cloud-code";
// 与 App / 文档站同站（*.tanle.cc.cd），HttpOnly cookie 才能随 fetch 自动携带
const API_BASE = "https://api.tanle.cc.cd";

export type CloudUser = { id: string; login: string; avatar: string };
export type AuthState = {
  loggedIn: boolean;
  user: CloudUser | null;
  githubConfigured: boolean;
};

export type CloudSnapshot = {
  envelope: BackupEnvelope;
  updatedAt: number;
  byteSize: number;
  identity: "github" | "code";
};

export type ClassInfo = { joinCode: string; title: string; isTeacher: boolean };

export type ClassReport = {
  joinCode: string;
  title: string;
  memberCount: number;
  syncedCount: number;
  averageXp: number;
  totalLessons: number;
  totalStars: number;
  xpByDate: Record<string, number>;
};

function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return (AbortSignal as unknown as { timeout: (n: number) => AbortSignal }).timeout(ms);
  }
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

export function getSyncCode(): string {
  if (typeof window === "undefined") return "";
  try { return localStorage.getItem(CODE_KEY) ?? ""; } catch { return ""; }
}

export function setSyncCode(code: string): void {
  try {
    const trimmed = code.trim();
    if (trimmed) localStorage.setItem(CODE_KEY, trimmed);
    else localStorage.removeItem(CODE_KEY);
  } catch { /* 隐私模式忽略 */ }
}

function valid(code: string): boolean {
  return code.length >= 6 && code.length <= 64 && /^[A-Za-z0-9_-]+$/.test(code);
}

async function parse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok || data?.error) {
    throw new Error(data?.error || `服务器返回 HTTP ${res.status}`);
  }
  return data;
}

/** 所有需要身份的请求都带 cookie（GitHub 登录凭据） */
function credentials(): RequestCredentials {
  return "include";
}

export function randomSyncCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "csf-" + [...bytes].map(b => b.toString(36).padStart(2, "0")).join("").slice(0, 12);
}

// ============================================================
// GitHub 登录
// ============================================================

export async function getAuthState(): Promise<AuthState> {
  const [meRes, healthRes] = await Promise.all([
    fetch(`${API_BASE}/api/auth/me`, { credentials: credentials(), signal: timeoutSignal(10000) }),
    fetch(`${API_BASE}/api/health`, { signal: timeoutSignal(10000) }),
  ]);
  const me = await meRes.json().catch(() => ({})) as { loggedIn?: boolean; user?: CloudUser };
  const health = await healthRes.json().catch(() => ({})) as { auth?: { githubConfigured?: boolean } };
  return {
    loggedIn: me.loggedIn === true,
    user: me.user ?? null,
    githubConfigured: health.auth?.githubConfigured === true,
  };
}

/** 跳转到 GitHub 授权页（当前页作为登录完成后返回的入口） */
export async function beginGithubLogin(): Promise<void> {
  // 把当前站点 origin 传给后端并写进签名 state，登录完成后回跳到这里；
  // 本地开发(127.0.0.1)与线上域名都能用同一套 OAuth 后端。
  const res = await fetch(`${API_BASE}/api/auth/github/start?front=${encodeURIComponent(window.location.origin)}`, {
    credentials: credentials(),
    signal: timeoutSignal(12000),
  });
  const data = await parse<{ url: string }>(res);
  // 回调完成后 Worker 会 302 回文档站的 /profile/?login=ok
  window.location.href = data.url;
}

export async function logoutGithub(): Promise<void> {
  await fetch(`${API_BASE}/api/auth/logout`, {
    method: "POST",
    credentials: credentials(),
    signal: timeoutSignal(10000),
  });
}

/** 把匿名同步码下的云端存档迁移到当前 GitHub 身份 */
export async function bindSyncCode(code: string): Promise<{ migrated: boolean; reason?: string }> {
  const res = await fetch(`${API_BASE}/api/auth/bind`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: credentials(),
    body: JSON.stringify({ code }),
    signal: timeoutSignal(15000),
  });
  return parse(res);
}

// ============================================================
// 存档同步
// ============================================================

export async function downloadSnapshot(code: string): Promise<CloudSnapshot> {
  const headers: Record<string, string> = {};
  if (valid(code)) headers["X-Sync-Code"] = code;
  const res = await fetch(`${API_BASE}/api/snapshot`, {
    headers,
    credentials: credentials(),
    signal: timeoutSignal(15000),
  });
  return parse<CloudSnapshot>(res);
}

export async function uploadSnapshot(
  code: string,
  envelope: BackupEnvelope,
  expectedUpdatedAt = 0,
): Promise<{ updatedAt: number; identity: "github" | "code" }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (valid(code)) headers["X-Sync-Code"] = code;
  const res = await fetch(
    `${API_BASE}/api/snapshot${expectedUpdatedAt > 0 ? `?expectedUpdatedAt=${expectedUpdatedAt}` : ""}`,
    {
      method: "POST",
      headers,
      credentials: credentials(),
      body: JSON.stringify(envelope),
      signal: timeoutSignal(20000),
    },
  );
  return parse(res);
}

export async function deleteSnapshot(code: string): Promise<void> {
  const headers: Record<string, string> = {};
  if (valid(code)) headers["X-Sync-Code"] = code;
  const res = await fetch(`${API_BASE}/api/snapshot`, {
    method: "DELETE",
    headers,
    credentials: credentials(),
    signal: timeoutSignal(15000),
  });
  await parse(res);
}

// ============================================================
// 班级
// ============================================================

async function jsonPost<T>(path: string, body: unknown, code: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (valid(code)) headers["X-Sync-Code"] = code;
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers,
    credentials: credentials(),
    body: JSON.stringify(body),
    signal: timeoutSignal(15000),
  });
  return parse<T>(res);
}

export async function createClass(code: string, title: string): Promise<{ joinCode: string }> {
  return jsonPost("/api/class", { title }, code);
}

export async function joinClass(code: string, joinCode: string): Promise<void> {
  await jsonPost("/api/class/join", { joinCode }, code);
}

export async function myClasses(code: string): Promise<{ classes: ClassInfo[] }> {
  const headers: Record<string, string> = {};
  if (valid(code)) headers["X-Sync-Code"] = code;
  const res = await fetch(`${API_BASE}/api/class/mine`, {
    headers,
    credentials: credentials(),
    signal: timeoutSignal(15000),
  });
  return parse(res);
}

export async function classReport(joinCode: string): Promise<ClassReport> {
  const res = await fetch(`${API_BASE}/api/class/report?joinCode=${encodeURIComponent(joinCode)}`, {
    credentials: credentials(),
    signal: timeoutSignal(15000),
  });
  return parse(res);
}
