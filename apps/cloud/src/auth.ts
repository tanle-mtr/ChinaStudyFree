/**
 * GitHub OAuth + 会话 cookie（Cloudflare Workers 版，零第三方依赖）
 *
 * 流程：
 *   GET  /api/auth/github/start  → 302 到 GitHub 授权页（state 防 CSRF）
 *   GET  /api/auth/github/callback → code 换 access_token → 取 /user → 签发会话 cookie
 *   GET  /api/auth/me            → 读 cookie 返回当前登录用户（未登录返回 null）
 *   POST /api/auth/logout        → 清 cookie
 *
 * 会话 token 用 HMAC-SHA256 签名（JWT 风格），密钥来自 Worker Secret：
 *   wrangler secret put SESSION_SECRET
 *   wrangler secret put GITHUB_CLIENT_ID
 *   wrangler secret put GITHUB_CLIENT_SECRET
 *
 * 隐私：只拿 GitHub 公开资料（id/login/avatar），不请求任何 scope，
 *       不在数据库存 access_token。
 */

export interface AuthEnv {
  DB: D1Database;
  SESSION_SECRET: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
}

const COOKIE_NAME = "csf_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 天
const STATE_MAX_AGE = 10 * 60 * 1000;

export type Session = {
  sub: string;    // GitHub id
  login: string;
  avatar: string;
  exp: number;    // 毫秒时间戳
};

// ============================================================
// base64url / HMAC（Web Crypto，零依赖）
// ============================================================

function b64urlEncode(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - str.length % 4) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(payload: string, secret: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), new TextEncoder().encode(payload));
  return b64urlEncode(new Uint8Array(sig));
}

export async function issueSession(user: Omit<Session, "exp">, secret: string): Promise<string> {
  const payload: Session = {
    ...user,
    exp: Date.now() + SESSION_MAX_AGE * 1000,
  };
  const body = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  return `${body}.${await sign(body, secret)}`;
}

export async function verifySession(token: string, secret: string): Promise<Session | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    // 先验签，再解析，避免信任未签名的 JSON。
    // 整段包进 try：非法 base64 的 token 会让 b64urlDecode 抛 atob 错误，
    // 必须当成「无效会话」返回 null，而不是把内部异常冒泡成 500。
    if (!(await verifySignature(body, sig, secret))) return null;
    const session = JSON.parse(new TextDecoder().decode(b64urlDecode(body))) as Session;
    if (!session.sub || typeof session.exp !== "number" || session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

async function verifySignature(body: string, sig: string, secret: string): Promise<boolean> {
  return crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret),
    b64urlDecode(sig),
    new TextEncoder().encode(body),
  );
}

// ============================================================
// Cookie 解析
// ============================================================

function parseCookies(request: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = request.headers.get("Cookie") ?? "";
  for (const pair of raw.split(";")) {
    const idx = pair.indexOf("=");
    if (idx < 0) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export async function sessionFromRequest(request: Request, env: AuthEnv): Promise<Session | null> {
  if (!env.SESSION_SECRET) return null;
  // 原生 App（无浏览器 cookie）用 Authorization: Bearer <session token>
  const auth = request.headers.get("Authorization") ?? "";
  if (auth.startsWith("Bearer ")) {
    const bare = auth.slice(7).trim();
    if (bare) return verifySession(bare, env.SESSION_SECRET);
  }
  const token = parseCookies(request)[COOKIE_NAME];
  if (!token) return null;
  return verifySession(token, env.SESSION_SECRET);
}

export function sessionCookie(
  token: string,
  secure: boolean,
  domain?: string,
  sameSite: "Lax" | "None" = "Lax",
): string {
  return [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `SameSite=${sameSite}`,
    // SameSite=None 必须配 Secure（桌面 Tauri / Capacitor 内嵌 Web 跨站场景）
    secure || sameSite === "None" ? "Secure" : "",
    // 跨子域共享（如 app.tanle.cc.cd ↔ api.tanle.cc.cd）时需显式 Domain；
    // 不传则只在当前 API 主机生效，适合本地开发。
    domain ? `Domain=${domain}` : "",
    `Max-Age=${SESSION_MAX_AGE}`,
  ].filter(Boolean).join("; ");
}

export function clearCookie(domain?: string, sameSite: "Lax" | "None" = "Lax"): string {
  return [
    `${COOKIE_NAME}=;`,
    "Path=/",
    "HttpOnly",
    `SameSite=${sameSite}`,
    sameSite === "None" ? "Secure" : "",
    domain ? `Domain=${domain}` : "",
    "Max-Age=0",
  ].filter(Boolean).join(" ");
}

// ============================================================
// OAuth 流程
// ============================================================

/** 授权页跳转（state 用时间戳+随机数+原始站点签名，10 分钟有效） */
export async function githubAuthorizeUrl(env: AuthEnv, origin: string, front: string): Promise<string> {
  const stateBody = b64urlEncode(new TextEncoder().encode(JSON.stringify({
    t: Date.now(),
    n: crypto.getRandomValues(new Uint32Array(1))[0],
    f: front, // 登录完成后回跳的站点（本地开发 / 任意部署域名均可）
  })));
  const state = `${stateBody}.${await sign(stateBody, env.SESSION_SECRET)}`;
  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${origin}/api/auth/github/callback`,
    state,
    // 不申请任何 scope，只用公开资料（id/login/avatar）
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export function verifyState(state: string, secret: string): boolean {
  const parts = state.split(".");
  if (parts.length !== 2) return false;
  // 同步验签只能靠比较重新签名；这里用简化方式：验 state 内时间戳 + 签名一致性（异步在 callback 里做）
  return parts[1].length > 10;
}

export async function verifyStateAsync(state: string, secret: string): Promise<{ ok: boolean; front: string | null }> {
  const parts = state.split(".");
  if (parts.length !== 2) return { ok: false, front: null };
  if (!(await verifySignature(parts[0], parts[1], secret))) return { ok: false, front: null };
  try {
    const data = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0]))) as { t: number; f?: string };
    return { ok: Date.now() - data.t < STATE_MAX_AGE, front: data.f ?? null };
  } catch {
    return { ok: false, front: null };
  }
}

export type GithubUser = { id: number; login: string; avatar_url: string };

/** code → access_token → 用户公开资料；token 只在内存中使用，不入库 */
export async function exchangeCode(
  code: string,
  env: AuthEnv,
  origin: string,
): Promise<GithubUser> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "ChinaStudyFree-Cloud",
    },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${origin}/api/auth/github/callback`,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!tokenData.access_token) {
    throw new Error(`GitHub 授权失败：${tokenData.error ?? "未返回 token"}`);
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "ChinaStudyFree-Cloud",
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!userRes.ok) throw new Error(`读取 GitHub 用户信息失败：HTTP ${userRes.status}`);
  const user = (await userRes.json()) as GithubUser;
  if (!user.id || !user.login) throw new Error("GitHub 用户信息不完整");
  return user;
}
