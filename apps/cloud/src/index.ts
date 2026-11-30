/**
 * ChinaStudyFree 云端后端（Cloudflare Workers + D1）
 *
 * 两个待做后端能力的实现：
 *   1. 云端学习存档同步 —— 用户设一个「同步码」，多端上传/下载 BackupEnvelope v1；
 *   2. 班级学习报告 —— 老师建班拿班级码，聚合成员进度（只出统计，不暴露个人存档）。
 *
 * 设计原则：
 *   - 零账号、零门槛：同步码即身份，服务端只存 SHA-256 哈希，不明文存储；
 *   - 离线优先：所有接口都是可选的，未配置同步码时 App 完全离线可用；
 *   - 与 @cstf/core 的 BackupEnvelope v1 完全兼容（透传 JSON，不解析字段语义）；
 *   - 只做数据搬运与聚合，不做判定逻辑（判定仍在 core，双端一致）。
 */

export interface Env {
  DB: D1Database;
}

const MAX_ENVELOPE_BYTES = 2 * 1024 * 1024; // 2 MB，足够 148 本教材的进度
const CODE_MIN = 6;
const CODE_MAX = 64;

// ============================================================
// 工具
// ============================================================

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Sync-Code, X-Class-Code",
  "Access-Control-Max-Age": "86400",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
  });
}

function fail(message: string, status = 400): Response {
  return json({ ok: false, error: message }, status);
}

function now(): number {
  return Date.now();
}

async function hash(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function validCode(code: string | null): code is string {
  return !!code && code.length >= CODE_MIN && code.length <= CODE_MAX
    && /^[A-Za-z0-9_-]+$/.test(code);
}

/** 生成 6 位班级码（避免 0/O/1/I 混淆） */
function makeClassCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map(b => alphabet[b % alphabet.length]).join("");
}

/** 只做结构性校验：字段语义由 @cstf/core 的 validateBackup 负责 */
function looksLikeEnvelope(value: unknown): value is { schema: string; version: number; data: object } {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return v.schema === "cstf-backup"
    && typeof v.version === "number" && v.version > 0
    && !!v.data && typeof v.data === "object";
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
    try {
      // 健康检查：无需任何参数
      if (path === "/api/health" && request.method === "GET") {
        return json({ ok: true, service: "chinastudyfree-cloud", version: 1 });
      }

      // ---- 存档同步 ----
      if (path === "/api/snapshot" && request.method === "GET") {
        return await getSnapshot(request, env);
      }
      if (path === "/api/snapshot" && request.method === "POST") {
        return await putSnapshot(request, env);
      }
      if (path === "/api/snapshot" && request.method === "DELETE") {
        return await deleteSnapshot(request, env);
      }

      // ---- 班级 ----
      if (path === "/api/class" && request.method === "POST") {
        return await createClass(request, env);
      }
      if (path === "/api/class/join" && request.method === "POST") {
        return await joinClass(request, env);
      }
      if (path === "/api/class/report" && request.method === "GET") {
        return await classReport(request, env);
      }
      if (path === "/api/class/mine" && request.method === "GET") {
        return await myClasses(request, env);
      }

      return fail("未知接口", 404);
    } catch (e) {
      const message = e instanceof Error ? e.message : "服务器内部错误";
      return fail(message, 500);
    }
  },
};

// ============================================================
// 存档同步
// ============================================================

async function getSnapshot(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("同步码格式不合法（6-64 位字母数字）");
  const h = await hash(code);
  const row = await env.DB.prepare(
    "SELECT envelope, updated_at, byte_size FROM snapshots WHERE code_hash = ?",
  ).bind(h).first<{ envelope: string; updated_at: number; byte_size: number }>();
  if (!row) return fail("云端还没有存档", 404);
  return json({
    ok: true,
    envelope: JSON.parse(row.envelope),
    updatedAt: row.updated_at,
    byteSize: row.byte_size,
  });
}

async function putSnapshot(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("同步码格式不合法（6-64 位字母数字）");
  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).length > MAX_ENVELOPE_BYTES) {
    return fail("存档为空或超过 2 MB 上限");
  }
  let envelope: unknown;
  try { envelope = JSON.parse(raw); } catch { return fail("存档不是合法 JSON"); }
  if (!looksLikeEnvelope(envelope)) return fail("不是合法的 cstf-backup 信封");

  const h = await hash(code);
  const ts = now();
  const url = new URL(request.url);
  const expected = Number(url.searchParams.get("expectedUpdatedAt") || 0);

  // 乐观锁：传了 expectedUpdatedAt 时，云端更新者必须一致，防止旧档覆盖新档
  if (expected > 0) {
    const current = await env.DB.prepare(
      "SELECT updated_at FROM snapshots WHERE code_hash = ?",
    ).bind(h).first<{ updated_at: number }>();
    if (current && current.updated_at !== expected) {
      return json({ ok: false, error: "云端存档已被其它设备更新，请先下载再上传", conflict: true }, 409);
    }
  }

  await env.DB.prepare(`
    INSERT INTO snapshots (code_hash, envelope, updated_at, byte_size, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(code_hash) DO UPDATE SET
      envelope = excluded.envelope,
      updated_at = excluded.updated_at,
      byte_size = excluded.byte_size
  `).bind(h, JSON.stringify(envelope), ts, raw.length, ts).run();

  return json({ ok: true, updatedAt: ts });
}

async function deleteSnapshot(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("同步码格式不合法");
  await env.DB.prepare("DELETE FROM snapshots WHERE code_hash = ?").bind(await hash(code)).run();
  return json({ ok: true });
}

// ============================================================
// 班级
// ============================================================

async function createClass(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("需要先设置同步码才能建班");
  const body = await request.json().catch(() => ({})) as { title?: string };
  const title = String(body.title ?? "").slice(0, 40);
  const teacherHash = await hash(code);

  // 生成不重复的班级码（最多试 5 次）
  let joinCode = "";
  for (let i = 0; i < 5; i++) {
    const candidate = makeClassCode();
    const exists = await env.DB.prepare(
      "SELECT 1 FROM classes WHERE join_code = ?",
    ).bind(candidate).first();
    if (!exists) { joinCode = candidate; break; }
  }
  if (!joinCode) return fail("班级码生成失败，请重试", 500);

  await env.DB.prepare(
    "INSERT INTO classes (join_code, teacher_hash, title, created_at) VALUES (?, ?, ?, ?)",
  ).bind(joinCode, teacherHash, title, now()).run();
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, code_hash, joined_at) VALUES ((SELECT id FROM classes WHERE join_code = ?), ?, ?)",
  ).bind(joinCode, teacherHash, now()).run();

  return json({ ok: true, joinCode, title });
}

async function joinClass(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("需要先设置同步码才能加入班级");
  const body = await request.json().catch(() => ({})) as { joinCode?: string };
  const joinCode = String(body.joinCode ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("班级码格式不合法（6 位）");
  const cls = await env.DB.prepare("SELECT id FROM classes WHERE join_code = ?")
    .bind(joinCode).first<{ id: number }>();
  if (!cls) return fail("班级不存在", 404);
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, code_hash, joined_at) VALUES (?, ?, ?)",
  ).bind(cls.id, await hash(code), now()).run();
  return json({ ok: true, joinCode });
}

async function myClasses(request: Request, env: Env): Promise<Response> {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("需要先设置同步码");
  const h = await hash(code);
  const rows = await env.DB.prepare(`
    SELECT c.join_code, c.title, c.teacher_hash = ? AS is_teacher
    FROM class_members m JOIN classes c ON c.id = m.class_id
    WHERE m.code_hash = ? ORDER BY m.joined_at DESC
  `).bind(h, h).all<{ join_code: string; title: string; is_teacher: number }>();
  return json({
    ok: true,
    classes: (rows.results ?? []).map(r => ({
      joinCode: r.join_code,
      title: r.title,
      isTeacher: r.is_teacher === 1,
    })),
  });
}

/**
 * 班级报告：只返回聚合统计，绝不返回个人存档内容。
 * 任何人拿到班级码都能看聚合（公益场景），但看不到谁是谁。
 */
async function classReport(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const joinCode = String(url.searchParams.get("joinCode") ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("班级码格式不合法");
  const cls = await env.DB.prepare(
    "SELECT id, title FROM classes WHERE join_code = ?",
  ).bind(joinCode).first<{ id: number; title: string }>();
  if (!cls) return fail("班级不存在", 404);

  const members = await env.DB.prepare(`
    SELECT s.envelope FROM class_members m
    JOIN snapshots s ON s.code_hash = m.code_hash
    WHERE m.class_id = ?
  `).bind(cls.id).all<{ envelope: string }>();

  let totalXp = 0, totalLessons = 0, totalStars = 0, active = 0;
  const xpByDate: Record<string, number> = {};
  for (const row of members.results ?? []) {
    try {
      const env1 = JSON.parse(row.envelope) as {
        data?: {
          xp?: number;
          completedLessons?: Record<string, { stars?: number }>;
          xpHistory?: Record<string, number>;
        };
      };
      const d = env1.data ?? {};
      if (typeof d.xp === "number") { totalXp += d.xp; active++; }
      const lessons = d.completedLessons ?? {};
      totalLessons += Object.keys(lessons).length;
      for (const r of Object.values(lessons)) {
        if (typeof r?.stars === "number") totalStars += r.stars;
      }
      for (const [date, xp] of Object.entries(d.xpHistory ?? {})) {
        if (typeof xp === "number") xpByDate[date] = (xpByDate[date] ?? 0) + xp;
      }
    } catch { /* 跳过损坏的单条存档，不影响全班 */ }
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
