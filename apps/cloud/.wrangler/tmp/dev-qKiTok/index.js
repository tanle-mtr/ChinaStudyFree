var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.ts
var MAX_ENVELOPE_BYTES = 2 * 1024 * 1024;
var CODE_MIN = 6;
var CODE_MAX = 64;
var corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Sync-Code, X-Class-Code",
  "Access-Control-Max-Age": "86400"
};
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}
__name(json, "json");
function fail(message, status = 400) {
  return json({ ok: false, error: message }, status);
}
__name(fail, "fail");
function now() {
  return Date.now();
}
__name(now, "now");
async function hash(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hash, "hash");
function validCode(code) {
  return !!code && code.length >= CODE_MIN && code.length <= CODE_MAX && /^[A-Za-z0-9_-]+$/.test(code);
}
__name(validCode, "validCode");
function makeClassCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}
__name(makeClassCode, "makeClassCode");
function looksLikeEnvelope(value) {
  if (!value || typeof value !== "object") return false;
  const v = value;
  return v.schema === "cstf-backup" && typeof v.version === "number" && v.version > 0 && !!v.data && typeof v.data === "object";
}
__name(looksLikeEnvelope, "looksLikeEnvelope");
var src_default = {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path === "/api/health" && request.method === "GET") {
        return json({ ok: true, service: "chinastudyfree-cloud", version: 1 });
      }
      if (path === "/api/snapshot" && request.method === "GET") {
        return await getSnapshot(request, env);
      }
      if (path === "/api/snapshot" && request.method === "POST") {
        return await putSnapshot(request, env);
      }
      if (path === "/api/snapshot" && request.method === "DELETE") {
        return await deleteSnapshot(request, env);
      }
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
      return fail("\u672A\u77E5\u63A5\u53E3", 404);
    } catch (e) {
      const message = e instanceof Error ? e.message : "\u670D\u52A1\u5668\u5185\u90E8\u9519\u8BEF";
      return fail(message, 500);
    }
  }
};
async function getSnapshot(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u540C\u6B65\u7801\u683C\u5F0F\u4E0D\u5408\u6CD5\uFF086-64 \u4F4D\u5B57\u6BCD\u6570\u5B57\uFF09");
  const h = await hash(code);
  const row = await env.DB.prepare(
    "SELECT envelope, updated_at, byte_size FROM snapshots WHERE code_hash = ?"
  ).bind(h).first();
  if (!row) return fail("\u4E91\u7AEF\u8FD8\u6CA1\u6709\u5B58\u6863", 404);
  return json({
    ok: true,
    envelope: JSON.parse(row.envelope),
    updatedAt: row.updated_at,
    byteSize: row.byte_size
  });
}
__name(getSnapshot, "getSnapshot");
async function putSnapshot(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u540C\u6B65\u7801\u683C\u5F0F\u4E0D\u5408\u6CD5\uFF086-64 \u4F4D\u5B57\u6BCD\u6570\u5B57\uFF09");
  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).length > MAX_ENVELOPE_BYTES) {
    return fail("\u5B58\u6863\u4E3A\u7A7A\u6216\u8D85\u8FC7 2 MB \u4E0A\u9650");
  }
  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    return fail("\u5B58\u6863\u4E0D\u662F\u5408\u6CD5 JSON");
  }
  if (!looksLikeEnvelope(envelope)) return fail("\u4E0D\u662F\u5408\u6CD5\u7684 cstf-backup \u4FE1\u5C01");
  const h = await hash(code);
  const ts = now();
  const url = new URL(request.url);
  const expected = Number(url.searchParams.get("expectedUpdatedAt") || 0);
  if (expected > 0) {
    const current = await env.DB.prepare(
      "SELECT updated_at FROM snapshots WHERE code_hash = ?"
    ).bind(h).first();
    if (current && current.updated_at !== expected) {
      return json({ ok: false, error: "\u4E91\u7AEF\u5B58\u6863\u5DF2\u88AB\u5176\u5B83\u8BBE\u5907\u66F4\u65B0\uFF0C\u8BF7\u5148\u4E0B\u8F7D\u518D\u4E0A\u4F20", conflict: true }, 409);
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
__name(putSnapshot, "putSnapshot");
async function deleteSnapshot(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u540C\u6B65\u7801\u683C\u5F0F\u4E0D\u5408\u6CD5");
  await env.DB.prepare("DELETE FROM snapshots WHERE code_hash = ?").bind(await hash(code)).run();
  return json({ ok: true });
}
__name(deleteSnapshot, "deleteSnapshot");
async function createClass(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u9700\u8981\u5148\u8BBE\u7F6E\u540C\u6B65\u7801\u624D\u80FD\u5EFA\u73ED");
  const body = await request.json().catch(() => ({}));
  const title = String(body.title ?? "").slice(0, 40);
  const teacherHash = await hash(code);
  let joinCode = "";
  for (let i = 0; i < 5; i++) {
    const candidate = makeClassCode();
    const exists = await env.DB.prepare(
      "SELECT 1 FROM classes WHERE join_code = ?"
    ).bind(candidate).first();
    if (!exists) {
      joinCode = candidate;
      break;
    }
  }
  if (!joinCode) return fail("\u73ED\u7EA7\u7801\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5", 500);
  await env.DB.prepare(
    "INSERT INTO classes (join_code, teacher_hash, title, created_at) VALUES (?, ?, ?, ?)"
  ).bind(joinCode, teacherHash, title, now()).run();
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, code_hash, joined_at) VALUES ((SELECT id FROM classes WHERE join_code = ?), ?, ?)"
  ).bind(joinCode, teacherHash, now()).run();
  return json({ ok: true, joinCode, title });
}
__name(createClass, "createClass");
async function joinClass(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u9700\u8981\u5148\u8BBE\u7F6E\u540C\u6B65\u7801\u624D\u80FD\u52A0\u5165\u73ED\u7EA7");
  const body = await request.json().catch(() => ({}));
  const joinCode = String(body.joinCode ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("\u73ED\u7EA7\u7801\u683C\u5F0F\u4E0D\u5408\u6CD5\uFF086 \u4F4D\uFF09");
  const cls = await env.DB.prepare("SELECT id FROM classes WHERE join_code = ?").bind(joinCode).first();
  if (!cls) return fail("\u73ED\u7EA7\u4E0D\u5B58\u5728", 404);
  await env.DB.prepare(
    "INSERT OR IGNORE INTO class_members (class_id, code_hash, joined_at) VALUES (?, ?, ?)"
  ).bind(cls.id, await hash(code), now()).run();
  return json({ ok: true, joinCode });
}
__name(joinClass, "joinClass");
async function myClasses(request, env) {
  const code = request.headers.get("X-Sync-Code");
  if (!validCode(code)) return fail("\u9700\u8981\u5148\u8BBE\u7F6E\u540C\u6B65\u7801");
  const h = await hash(code);
  const rows = await env.DB.prepare(`
    SELECT c.join_code, c.title, c.teacher_hash = ? AS is_teacher
    FROM class_members m JOIN classes c ON c.id = m.class_id
    WHERE m.code_hash = ? ORDER BY m.joined_at DESC
  `).bind(h, h).all();
  return json({
    ok: true,
    classes: (rows.results ?? []).map((r) => ({
      joinCode: r.join_code,
      title: r.title,
      isTeacher: r.is_teacher === 1
    }))
  });
}
__name(myClasses, "myClasses");
async function classReport(request, env) {
  const url = new URL(request.url);
  const joinCode = String(url.searchParams.get("joinCode") ?? "").trim().toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(joinCode)) return fail("\u73ED\u7EA7\u7801\u683C\u5F0F\u4E0D\u5408\u6CD5");
  const cls = await env.DB.prepare(
    "SELECT id, title FROM classes WHERE join_code = ?"
  ).bind(joinCode).first();
  if (!cls) return fail("\u73ED\u7EA7\u4E0D\u5B58\u5728", 404);
  const members = await env.DB.prepare(`
    SELECT s.envelope FROM class_members m
    JOIN snapshots s ON s.code_hash = m.code_hash
    WHERE m.class_id = ?
  `).bind(cls.id).all();
  let totalXp = 0, totalLessons = 0, totalStars = 0, active = 0;
  const xpByDate = {};
  for (const row of members.results ?? []) {
    try {
      const env1 = JSON.parse(row.envelope);
      const d = env1.data ?? {};
      if (typeof d.xp === "number") {
        totalXp += d.xp;
        active++;
      }
      const lessons = d.completedLessons ?? {};
      totalLessons += Object.keys(lessons).length;
      for (const r of Object.values(lessons)) {
        if (typeof r?.stars === "number") totalStars += r.stars;
      }
      for (const [date, xp] of Object.entries(d.xpHistory ?? {})) {
        if (typeof xp === "number") xpByDate[date] = (xpByDate[date] ?? 0) + xp;
      }
    } catch {
    }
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
    xpByDate
  });
}
__name(classReport, "classReport");

// C:/Users/Administrator/.workbuddy/binaries/node/workspace/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// C:/Users/Administrator/.workbuddy/binaries/node/workspace/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-4NEKwl/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// C:/Users/Administrator/.workbuddy/binaries/node/workspace/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-4NEKwl/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
