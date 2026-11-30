"use client";

/**
 * update.ts — 检查更新（Web / 桌面 / iOS 共用，对齐安卓 UpdateManager.java）
 *
 * 查询 GitHub latest Release，按 major.minor.patch 比较客户端版本。
 * 网页版部署后刷新即生效；桌面与手机端按提示下载新安装包。
 * 网络失败时抛错，由 UI 给出 Releases 页面兜底入口（不影响离线学习）。
 */

export const APP_VERSION = "3.5.0";
export const RELEASES_PAGE = "https://github.com/tanle-mtr/ChinaStudyFree/releases";

const API_LATEST =
  "https://api.github.com/repos/tanle-mtr/ChinaStudyFree/releases/latest";

export type UpdateInfo = {
  current: string;
  latest: string;
  tag: string;
  notes: string;
  publishedAt: string;
  hasUpdate: boolean;
};

/** 只比较前三段数字，忽略 v 前缀与预发布后缀 */
function parseVersion(v: string): number[] {
  const parts = String(v ?? "").replace(/^v/i, "").split(".");
  return [0, 1, 2].map(i => {
    const n = Number.parseInt(String(parts[i] ?? "0").replace(/[^0-9]/g, ""), 10);
    return Number.isFinite(n) ? n : 0;
  });
}

export function isNewer(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return (AbortSignal as unknown as { timeout: (n: number) => AbortSignal }).timeout(ms);
  }
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

/** 查询最新 Release；失败抛中文错误。 */
export async function checkForUpdate(): Promise<UpdateInfo> {
  const r = await fetch(API_LATEST, {
    headers: { Accept: "application/vnd.github+json" },
    signal: timeoutSignal(12000),
  });
  if (!r.ok) throw new Error(`GitHub 返回 HTTP ${r.status}`);
  const data = (await r.json()) as {
    tag_name?: string;
    body?: string;
    published_at?: string;
  };
  const tag = String(data.tag_name ?? "").trim();
  if (!tag) throw new Error("最新版本信息不完整");
  const latest = tag.replace(/^v/i, "");
  let notes = String(data.body ?? "").trim();
  if (notes.length > 240) notes = `${notes.slice(0, 240)}…`;

  return {
    current: APP_VERSION,
    latest,
    tag,
    notes,
    publishedAt: data.published_at ?? "",
    hasUpdate: isNewer(latest, APP_VERSION),
  };
}
