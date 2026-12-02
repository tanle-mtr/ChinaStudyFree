---
title: 云端 API
---

云端服务是可选的公益免费后端，基于 **Cloudflare Workers + D1**，源码在 `apps/cloud/`。所有接口都是 JSON，统一前缀 `https://api.tanle.cc.cd`。

## 认证

三种凭据，后端统一映射为 `identity_hash`：

| 方式 | 适用端 | 传递方式 |
| --- | --- | --- |
| GitHub 登录 | Web / 桌面 / iOS | HttpOnly cookie `csf_session` |
| GitHub 登录 | 安卓原生 | `Authorization: Bearer <token>` |
| 同步码 | 全部（匿名兼容） | `X-Sync-Code: <同步码>` |

GitHub 登录用户身份为 `sha256("gh:" + github_id)`，同步码用户为 `sha256(同步码)`。**同一 GitHub 账号四端共用一份存档**。

## 接口

### `GET /api/health`

返回服务状态与 OAuth 配置情况。

```json
{ "ok": true, "service": "chinastudyfree-cloud", "version": 2,
  "auth": { "githubConfigured": true } }
```

### `GET /api/auth/github/start?front=<origin>`

生成 GitHub 授权 URL。`front` 是登录完成后回跳的站点，支持 http(s) 站点与 App deep link `chinastudyfree://oauth`。返回值：

```json
{ "ok": true, "url": "https://github.com/login/oauth/authorize?..." }
```

### `GET /api/auth/github/callback?code=...&state=...`

OAuth 回跳。校验签名 state 后签发 30 天 HMAC-SHA256 会话：
- 浏览器来源 → 302 回 `front/profile/?login=ok` 并设 cookie
- App deep link → 302 到 `chinastudyfree://oauth?login=ok&token=...&user=...`

### `GET /api/auth/me`

返回当前登录态 `{"loggedIn": true, "user": {"login": "...", "avatar": "..."}}`。

### `POST /api/auth/logout` · `POST /api/auth/bind`

退出登录；或把匿名同步码的存档迁移到当前 GitHub 身份（不删除原档）。

### `GET /api/snapshot`

下载当前身份的存档信封，返回 `{"envelope": {...}, "updatedAt": 123, "identity": "github"}`。

### `POST /api/snapshot?expectedUpdatedAt=<n>`

上传存档信封 `BackupEnvelope v1`。带 `expectedUpdatedAt` 时启用**乐观锁**：云端已被其它设备更新（时间戳不匹配）返回 409，提示先下载再上传，避免老设备覆盖新进度。

### `DELETE /api/snapshot`

删除当前身份的云端存档（本机进度不受影响）。

### 班级接口

- `POST /api/class` 建班，返回 6 位班级码
- `POST /api/class/join` 用班级码加入
- `GET /api/class/mine` 我的班级列表
- `GET /api/class/report` 聚合报告（只返回统计，不暴露任何个人存档）

## 隐私边界

- GitHub 只读取公开 `id / login / avatar`，**不申请任何 scope、不存 access_token**。
- 会话 cookie 带 `HttpOnly + SameSite + Secure`，HMAC-SHA256 签名，30 天有效。
- 同步码只存 SHA-256 哈希，服务端没有明文身份。
- 班级报告只返回聚合值。

## 本地开发

```bash
cd apps/cloud
wrangler dev          # 本地起 Worker
npm run typecheck
wrangler deploy       # 部署到已绑定的 api.tanle.cc.cd
```

需要三个 Secret：`SESSION_SECRET`、`GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`（用 `wrangler secret put` 设置，绝不入库）。
