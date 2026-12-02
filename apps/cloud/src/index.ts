/**
 * ChinaStudyFree 云端后端（Cloudflare Workers + D1）
 *
 * 身份体系（统一 identity_hash）：
 *   1. GitHub OAuth（推荐）：登录 cookie → identity = SHA256("gh:" + github_id)
 *      换设备只要登录同一 GitHub 账号，进度自动回来；
 *   2. 匿名同步码（兼容/离线场景下仍可用）：identity = SHA256(同步码)。
 *
 * API：
 *   /api/health
 *   /api/auth/github/start · /callback · /api/auth/me · /logout · /bind
 *   /api/snapshot GET/POST/DELETE   —— 存档上传下载（自动同步的基础）
 *   /api/class POST/join/mine/report —— 班级绑定与聚合报告
 *
 * 隐私：GitHub 只取公开 id/login/avatar，不申请 scope、不存 access_token；
 *       会话用 HMAC 签名 cookie（HttpOnly + SameSite=Lax + Secure），30 天有效。
 */

import {
  type AuthEnv,
  type Session,
  githubAuthorizeUrl,
  verifyStateAsync,
  exchangeCode,
  issueSession,
  sessionFromRequest,
  sessionCookie,
  clearCookie,
} from "./auth";

export type Env = AuthEnv;

const MAX_ENVELOPE_BYTES = 2 * 1024 * 1024;
const CODE_MIN = 6;
const CODE_MAX = 64;

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Sync-Code",
  "Access-Control-Max-Age": "86400",
};

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders, ...extraHeaders },
  });
}

function fail(message: string, status = 400): Response {
  return json({ ok: false, error: message }, status);
}

function now(): number {
  return Date.now();
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function validCode(code: string | null): code is string {
  return !!code && code.length >= CODE_MIN && code.length <= CODE_MAX
    && /^[A-Za-z0-9_-]+$/.test(code);
}

function makeClassCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map(b => alphabet[b % alphabet.length]).join("");
}

/** 前端与 API 同站时设置父域，让 fetch 能自动带上 HttpOnly cookie */
function cookieDomainFor(origin: string): string | undefined {
  try {
    const host = new URL(origin).hostname;
    if (host.endsWith(".tanle.cc.cd") || host === "tanle.cc.cd") return "tanle.cc.cd";
    if (host.endsWith(".tanle.xyz") || host === "tanle.xyz") return "tanle.xyz";
  } catch { /* 无 Origin 时不设 Domain */ }
  return undefined;
}

/** 原生 App 的 OAuth 回跳 scheme（安卓/iOS 共用，白名单避免开放重定向） */
const APP_SCHEME = "chinastudyfree://oauth";

function looksLikeEnvelope(value: unknown): value is { schema: string; version: number; data: object } {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.schema === "cstf-backup"
    && typeof v.version === "number" && v.version > 0
    && !!v.data && typeof v.data === "object";
}

/**
 * 统一身份解析：cookie（GitHub 登录）优先，否则退回 X-Sync-Code。
 * 返回 null 表示未认证。
 */
async function identityOf(request: Request, env: Env): Promise<{ hash: string; kind: "github" | "code"; session?: Session } | null> {
  const session = await sessionFromRequest(request, env);
  if (session) {
    return { hash: await sha256(`gh:${session.sub}`), kind: "github", session };
  }
  const code = request.headers.get("X-Sync-Code");
  if (validCode(code)) return { hash: await sha256(code), kind: "code" };
  return null;
}

async function requireIdentity(request: Request, env: Env): Promise<{ hash: string; kind: "github" | "code"; session?: Session }> {
  const identity = await identityOf(request, env);
  if (!identity) throw new Error("请先登录 GitHub，或设置 6-64 位的同步码");
  return identity;
}

// ============================================================
// Router
// ============================================================

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    const url = new URL(request.url);
    const path = url.pathname;
    const origin = url.origin;
    try {
      if (path === "/api/health" && request.method === "GET") {
        return json({
          ok: true,
          service: "chinastudyfree-cloud",
          version: 2,
          auth: { githubConfigured: !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET && env.SESSION_SECRET) },
        });
      }

      // ---- GitHub OAuth ----
      if (path === "/api/auth/github/start" && request.method === "GET") {
        if (!env.GITHUB_CLIENT_ID || !env.SESSION_SECRET) {
          return fail("GitHub 登录尚未配置（缺少 Client ID / Session Secret）", 503);
        }
        // 前端把自己的站点 origin 作为 front 传入，登录完成后回跳到它；
        // 本地开发（127.0.0.1）与线上域名都能用同一套后端。
        // 原生 App 传自定义 scheme（chinastudyfree://oauth）走 deep link 回跳。
        const rawFront = url.searchParams.get("front") ?? "";
        let front = "https://chinastudy.tanle.cc.cd";
        if (rawFront === APP_SCHEME) {
          front = APP_SCHEME;
        } else if (rawFront) {
          try {
            const u = new URL(rawFront);
            // 只允许 http(s)，避免 javascript: 等危险协议
            if (u.protocol === "http:" || u.protocol === "https:") front = u.origin;
          } catch { /* 非法值用默认文档站 */ }
        }
        return json({ ok: true, url: await githubAuthorizeUrl(env, origin, front) });
      }
      if (path === "/api/auth/github/callback" && request.method === "GET") {
        return await githubCallback(request, env, origin);
      }
      if (path === "/api/auth/me" && request.method === "GET") {
        const session = await sessionFromRequest(request, env);
        if (!session) return json({ ok: true, loggedIn: false, user: null });
        return json({
          ok: true,
          loggedIn: true,
          user: { login: session.login, avatar: session.avatar, id: session.sub },
        });
      }
      if (path === "/api/auth/logout" && request.method === "POST") {
        // 清除时 Domain / SameSite 必须与签发时一致，否则跨子域 cookie 清不掉
        const origin = request.headers.get("Origin") ?? "";
        const cookieDomain = cookieDomainFor(origin);
        return json({ ok: true }, 200, {
          "Set-Cookie": clearCookie(cookieDomain, cookieDomain ? "Lax" : "None"),
        });
      }
      // 绑定：把匿名同步码的存档迁移到当前 GitHub 身份（不删除原档）
      if (path === "/api/auth/bind" && request.method === "POST") {
        return await bindCode(request, env);
      }

      // ---- 存档同步 ----
      if (path === "/api/snapshot" && request.method === "GET") return await getSnapshot(request, env);
      if (path === "/api/snapshot" && request.method === "POST") return await putSnapshot(request, env);
      if (path === "/api/snapshot" && request.method === "DELETE") return await deleteSnapshot(request, env);

      // ---- 班级 ----
      if (path === "/api/class" && request.method === "POST") return await createClass(request, env);
      if (path === "/api/class/join" && request.method === "POST") return await joinClass(request, env);
      if (path === "/api/class/report" && request.method === "GET") return await classReport(request, env);
      if (path === "/api/class/mine" && request.method === "GET") return await myClasses(request, env);

      return fail("未知接口", 404);
    } catch (e) {
      const message = e instanceof Error ? e.message : "服务器内部错误";
      return fail(message, message.includes("请先登录") ? 401 : 500);
    }
  },
};

// ============================================================
// GitHub OAuth callbacks
// ============================================================

async function githubCallback(request: Request, env: Env, origin: string): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state") ?? "";
  const error = url.searchParams.get("error");
  // 回跳地址从签名 state 中取（start 时由前端传入），防止开放重定向
  const stateCheck = env.SESSION_SECRET ? await verifyStateAsync(state, env.SESSION_SECRET) : { ok: false, front: null };
  const front = stateCheck.front || "https://chinastudy.tanle.cc.cd";

  const errRedirect = (reason: string) => {
    const r = encodeURIComponent(reason).slice(0, 120);
    return Response.redirect(
      front === APP_SCHEME ? `${APP_SCHEME}?login=error&reason=${r}` : `${front}/profile/?login=error&reason=${r}`,
      302,
    );
  };
  if (error || !code) return errRedirect(error ?? "no_code");
  if (!env.SESSION_SECRET || !stateCheck.ok) return errRedirect("bad_state");

  try {
    const user = await exchangeCode(code, env, origin);
    const token = await issueSession(
      { sub: String(user.id), login: user.login, avatar: user.avatar_url },
      env.SESSION_SECRET,
    );
    // 记录公开资料（不存 token）
    await env.DB.prepare(`
      INSERT INTO github_users (github_id, login, avatar_url, first_seen, last_seen)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(github_id) DO UPDATE SET
        login = excluded.login, avatar_url = excluded.avatar_url, last_seen = excluded.last_seen
    `).bind(String(user.id), user.login, user.avatar_url, now(), now()).run();

    // 原生 App：deep link 回跳并把 session token 交给 App（无浏览器 cookie 可用）
    if (front === APP_SCHEME) {
      const login = encodeURIComponent(user.login);
      return Response.redirect(
        `${APP_SCHEME}?login=ok&token=${encodeURIComponent(token)}&user=${login}`, 302,
      );
    }

    const frontUrl = new URL(front);
    const secure = frontUrl.protocol === "https:";
    // 同站（*.tanle.cc.cd）用 Lax + 父域；桌面 Tauri / Capacitor / 本地开发是跨站，
    // 必须 SameSite=None; Secure 才能让浏览器在 fetch 时带上 cookie。
    const cookieDomain = cookieDomainFor(front);
    const sameSite = cookieDomain ? "Lax" as const : "None" as const;
    // Workers 的 Response.redirect 不接受自定义头，手动构造 302 才能带 Set-Cookie
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${front}/profile/?login=ok`,
        "Set-Cookie": sessionCookie(token, secure, cookieDomain, sameSite),
      },
    });
  } catch (e) {
    return errRedirect(e instanceof Error ? e.message : "auth_failed");
  }
}

async function bindCode(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  if (identity.kind !== "github") return fail("仅 GitHub 登录用户需要绑定同步码");
  const body = await request.json().catch(() => ({})) as { code?: string };
  if (!validCode(body.code ?? null)) return fail("同步码格式不合法（6-64 位字母数字）");
  const sourceHash = await sha256(body.code!);
  const source = await env.DB.prepare(
    "SELECT envelope, updated_at, byte_size FROM snapshots WHERE identity_hash = ?",
  ).bind(sourceHash).first<{ envelope: string; updated_at: number; byte_size: number }>();
  if (!source) return fail("该同步码下没有云端存档", 404);

  const target = await env.DB.prepare(
    "SELECT updated_at FROM snapshots WHERE identity_hash = ?",
  ).bind(identity.hash).first<{ updated_at: number }>();
  // 原则：不覆盖更新的存档；只在目标不存在或目标更旧时迁移
  if (target && target.updated_at >= source.updated_at) {
    return json({ ok: true, migrated: false, reason: "当前 GitHub 账号的存档更新，已保留" });
  }
  await env.DB.prepare(`
    INSERT INTO snapshots (identity_hash, envelope, updated_at, byte_size, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(identity_hash) DO UPDATE SET
      envelope = excluded.envelope, updated_at = excluded.updated_at, byte_size = excluded.byte_size
  `).bind(identity.hash, source.envelope, source.updated_at, source.byte_size, now()).run();
  return json({ ok: true, migrated: true });
}

// ============================================================
// 存档同步
// ============================================================

async function getSnapshot(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  const row = await env.DB.prepare(
    "SELECT envelope, updated_at, byte_size FROM snapshots WHERE identity_hash = ?",
  ).bind(identity.hash).first<{ envelope: string; updated_at: number; byte_size: number }>();
  if (!row) return fail("云端还没有存档", 404);
  return json({
    ok: true,
    identity: identity.kind,
    envelope: JSON.parse(row.envelope),
    updatedAt: row.updated_at,
    byteSize: row.byte_size,
  });
}

async function putSnapshot(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).length > MAX_ENVELOPE_BYTES) {
    return fail("存档为空或超过 2 MB 上限");
  }
  let envelope: unknown;
  try { envelope = JSON.parse(raw); } catch { return fail("存档不是合法 JSON"); }
  if (!looksLikeEnvelope(envelope)) return fail("不是合法的 cstf-backup 信封");

  const ts = now();
  const url = new URL(request.url);
  const expected = Number(url.searchParams.get("expectedUpdatedAt") || 0);
  if (expected > 0) {
    const current = await env.DB.prepare(
      "SELECT updated_at FROM snapshots WHERE identity_hash = ?",
    ).bind(identity.hash).first<{ updated_at: number }>();
    if (current && current.updated_at !== expected) {
      return json({ ok: false, error: "云端存档已被其它设备更新，请先下载再上传", conflict: true }, 409);
    }
  }

  await env.DB.prepare(`
    INSERT INTO snapshots (identity_hash, envelope, updated_at, byte_size, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(identity_hash) DO UPDATE SET
      envelope = excluded.envelope, updated_at = excluded.updated_at, byte_size = excluded.byte_size
  `).bind(identity.hash, JSON.stringify(envelope), ts, raw.length, ts).run();

  return json({ ok: true, identity: identity.kind, updatedAt: ts });
}

async function deleteSnapshot(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  await env.DB.prepare("DELETE FROM snapshots WHERE identity_hash = ?").bind(identity.hash).run();
  return json({ ok: true });
}

// ============================================================
// 班级
// ============================================================

async function createClass(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  const body = await request.json().catch(() => ({})) as { title?: string };
  const title = String(body.title ?? "").slice(0, 40);
  let joinCode = "";
  for (let i = 0; i < 5; i++) {
    const candidate = makeClassCode();
    const exists = await env.DB.prepare("SELECT 1 FROM classes WHERE join_code = ?").bind(candidate).first();
    if (!exists) { joinCode = candidate; break; }
  }
  if (!joinCode) return fail("班级码生成失败，请重试", 500);

  await env.DB.prepare(
    "INSERT INTO classes (join_code, teacher_hash, title, created_at) VALUES (?, ?, ?, ?)",
  ).bind(joinCode, identity.hash, title, now()).run();
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, identity_hash, joined_at) VALUES ((SELECT id FROM classes WHERE join_code = ?), ?, ?)",
  ).bind(joinCode, identity.hash, now()).run();
  return json({ ok: true, joinCode, title });
}

async function joinClass(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  const body = await request.json().catch(() => ({})) as { joinCode?: string };
  const joinCode = String(body.joinCode ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("班级码格式不合法（6 位）");
  const cls = await env.DB.prepare("SELECT id FROM classes WHERE join_code = ?")
    .bind(joinCode).first<{ id: number }>();
  if (!cls) return fail("班级不存在", 404);
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, identity_hash, joined_at) VALUES (?, ?, ?)",
  ).bind(cls.id, identity.hash, now()).run();
  return json({ ok: true, joinCode });
}

async function myClasses(request: Request, env: Env): Promise<Response> {
  const identity = await requireIdentity(request, env);
  const rows = await env.DB.prepare(`
    SELECT c.join_code, c.title, c.teacher_hash = ? AS is_teacher
    FROM class_members m JOIN classes c ON c.id = m.class_id
    WHERE m.identity_hash = ? ORDER BY m.joined_at DESC
  `).bind(identity.hash, identity.hash).all<{ join_code: string; title: string; is_teacher: number }>();
  return json({
    ok: true,
    classes: (rows.results ?? []).map(r => ({
      joinCode: r.join_code, title: r.title, isTeacher: r.is_teacher === 1,
    })),
  });
}

async function classReport(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const joinCode = String(url.searchParams.get("joinCode") ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("班级码格式不合法");
  const cls = await env.DB.prepare("SELECT id, title FROM classes WHERE join_code = ?")
    .bind(joinCode).first<{ id: number; title: string }>();
  if (!cls) return fail("班级不存在", 404);

  const members = await env.DB.prepare(`
    SELECT s.envelope FROM class_members m
    JOIN snapshots s ON s.identity_hash = m.identity_hash
    WHERE m.class_id = ?
  `).bind(cls.id).all<{ envelope: string }>();

  let totalXp = 0, totalLessons = 0, totalStars = 0, active = 0;
  const xpByDate: Record<string, number> = {};
  for (const row of members.results ?? []) {
    try {
      const parsed = JSON.parse(row.envelope) as {
        data?: {
          xp?: number;
          completedLessons?: Record<string, { stars?: number }>;
          xpHistory?: Record<string, number>;
        };
      };
      const d = parsed.data ?? {};
      if (typeof d.xp === "number") { totalXp += d.xp; active++; }
      const lessons = d.completedLessons ?? {};
      totalLessons += Object.keys(lessons).length;
      for (const r of Object.values(lessons)) {
        if (typeof r?.stars === "number") totalStars += r.stars;
      }
      for (const [date, xp] of Object.entries(d.xpHistory ?? {})) {
        if (typeof xp === "number") xpByDate[date] = (xpByDate[date] ?? 0) + xp;
      }
    } catch { /* 跳过损坏的单条，不影响全班 */ }
  }

  const count = members.results?.length ?? 0;
  return json({
    ok: true,
    joinCode,
    title: cls.title,
    memberCount: count,
    syncedCount: active,
    averageXp: active > 0 ? Math.round(totalXp / active) : 0,
    totalLessons,
    totalStars,
    xpByDate,
  });
}
