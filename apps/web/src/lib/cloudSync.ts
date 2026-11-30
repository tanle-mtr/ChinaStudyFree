"use client";

/**
 * cloudSync.ts —— 云端存档同步客户端（可选功能，离线优先）
 *
 * 后端：Cloudflare Workers + D1（apps/cloud），API 见该目录下的 src/index.ts。
 * 设计契约：
 *   - 同步码是唯一身份，服务端只存 SHA-256；本模块把它存在独立的 localStorage
 *     key（csf-cloud-code），绝不触碰 csf-progress-v1；
 *   - 所有请求失败都只返回错误文案，不抛到 UI 之外；无网络时 App 照常学习；
 *   - 上传带 updatedAt 乐观锁，避免旧设备覆盖新进度。
 */

import type { BackupEnvelope } from "@cstf/core/backup";

const CODE_KEY = "csf-cloud-code";
const API_BASE = "https://chinastudyfree-cloud.tanle-mtr.workers.dev";

export type CloudSnapshot = {
  envelope: BackupEnvelope;
  updatedAt: number;
  byteSize: number;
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
  try {
    return localStorage.getItem(CODE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setSyncCode(code: string): void {
  try {
    const trimmed = code.trim();
    if (trimmed) localStorage.setItem(CODE_KEY, trimmed);
    else localStorage.removeItem(CODE_KEY);
  } catch {
    /* 隐私模式下存储不可用，本次会话内仍可用（调用方持有 state） */
  }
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

/** 生成随机同步码（用户可改成自己好记的） */
export function randomSyncCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "csf-" + [...bytes].map(b => b.toString(36).padStart(2, "0")).join("").slice(0, 12);
}

export async function downloadSnapshot(code: string): Promise<CloudSnapshot> {
  if (!valid(code)) throw new Error("同步码需 6-64 位字母、数字、下划线或连字符");
  const res = await fetch(`${API_BASE}/api/snapshot`, {
    headers: { "X-Sync-Code": code },
    signal: timeoutSignal(15000),
  });
  return parse<CloudSnapshot>(res);
}

export async function uploadSnapshot(
  code: string,
  envelope: BackupEnvelope,
  expectedUpdatedAt = 0,
): Promise<{ updatedAt: number }> {
  if (!valid(code)) throw new Error("同步码需 6-64 位字母、数字、下划线或连字符");
  const res = await fetch(
    `${API_BASE}/api/snapshot${expectedUpdatedAt > 0 ? `?expectedUpdatedAt=${expectedUpdatedAt}` : ""}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Sync-Code": code },
      body: JSON.stringify(envelope),
      signal: timeoutSignal(20000),
    },
  );
  return parse<{ updatedAt: number }>(res);
}

export async function deleteSnapshot(code: string): Promise<void> {
  if (!valid(code)) throw new Error("同步码不合法");
  const res = await fetch(`${API_BASE}/api/snapshot`, {
    method: "DELETE",
    headers: { "X-Sync-Code": code },
    signal: timeoutSignal(15000),
  });
  await parse(res);
}

export async function createClass(code: string, title: string): Promise<{ joinCode: string }> {
  const res = await fetch(`${API_BASE}/api/class`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Sync-Code": code },
    body: JSON.stringify({ title }),
    signal: timeoutSignal(15000),
  });
  return parse<{ joinCode: string }>(res);
}

export async function joinClass(code: string, joinCode: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/class/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Sync-Code": code },
    body: JSON.stringify({ joinCode }),
    signal: timeoutSignal(15000),
  });
  await parse(res);
}

export async function myClasses(code: string): Promise<{ classes: ClassInfo[] }> {
  const res = await fetch(`${API_BASE}/api/class/mine`, {
    headers: { "X-Sync-Code": code },
    signal: timeoutSignal(15000),
  });
  return parse<{ classes: ClassInfo[] }>(res);
}

export async function classReport(joinCode: string): Promise<ClassReport> {
  const res = await fetch(`${API_BASE}/api/class/report?joinCode=${encodeURIComponent(joinCode)}`, {
    signal: timeoutSignal(15000),
  });
  return parse<ClassReport>(res);
}
