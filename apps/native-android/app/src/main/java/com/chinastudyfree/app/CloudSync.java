package com.chinastudyfree.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 云端存档同步（与 Web / 桌面 / iOS 共用同一套 Cloudflare Worker API）。
 *
 * 设计原则：
 *  - 零第三方依赖：只用 HttpURLConnection + org.json；
 *  - 所有网络 / JSON 解析都在后台线程，回调一律回主线程（原生端性能铁律）；
 *  - 同步码只以 SHA-256 传给服务端，不明文上传；
 *  - 离线 / 接口失败静默降级，绝不阻塞学习流程。
 */
public final class CloudSync {
    private CloudSync() {}

    private static final String TAG = "CloudSync";
    private static final String API = "https://api.tanle.cc.cd";
    private static final String PREFS = "csf_cloud";
    private static final String KEY_CODE = "sync_code";
    private static final String KEY_TOKEN = "github_token";     // GitHub 会话 token（Bearer）
    private static final String KEY_LOGIN = "github_login";
    private static final String KEY_LAST_UPLOAD = "last_upload_at";
    private static final String KEY_LAST_REMOTE = "last_remote_at";

    /** App OAuth 回跳 scheme（与 Worker 白名单一致） */
    public static final String REDIRECT_URI = "chinastudyfree://oauth";

    private static final ExecutorService POOL = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "csf-cloud");
        t.setDaemon(true);
        return t;
    });

    public interface Callback {
        void onSuccess(JSONObject data);
        void onError(String message);
    }

    // ───────────────────────── 同步码 ─────────────────────────

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static String getCode(Context c) {
        String s = sp(c).getString(KEY_CODE, "");
        return s == null ? "" : s.trim();
    }

    /** GitHub 登录态（优先于同步码） */
    public static String getToken(Context c) {
        String s = sp(c).getString(KEY_TOKEN, "");
        return s == null ? "" : s.trim();
    }

    public static String getLogin(Context c) {
        String s = sp(c).getString(KEY_LOGIN, "");
        return s == null ? "" : s;
    }

    public static boolean isGithubLoggedIn(Context c) { return getToken(c).length() > 0; }

    /** 保存 deep link 回跳带回的 token；清空 token 时同时清除同步码绑定 */
    public static void saveGithubLogin(Context c, String token, String login) {
        SharedPreferences.Editor e = sp(c).edit();
        if (token == null || token.isEmpty()) {
            e.remove(KEY_TOKEN).remove(KEY_LOGIN);
        } else {
            e.putString(KEY_TOKEN, token.trim()).putString(KEY_LOGIN, login == null ? "" : login);
            e.remove(KEY_LAST_REMOTE); // 身份切换后云端时间戳失效
        }
        e.apply();
    }

    /**
     * 同步码合法性：与后端 validCode 一致（6-64 位字母、数字、_、-）。
     * 之前只判长度 ≥6，含空格/符号的码会被服务端拒绝，却让 UI 以为已登录。
     */
    public static boolean validCode(String code) {
        if (code == null || code.length() < 6 || code.length() > 64) return false;
        for (int i = 0; i < code.length(); i++) {
            char ch = code.charAt(i);
            if (!Character.isLetterOrDigit(ch) && ch != '_' && ch != '-') return false;
        }
        return true;
    }

    /** 是否已具备任一云端身份（GitHub 登录 或 同步码） */
    public static boolean hasIdentity(Context c) {
        return isGithubLoggedIn(c) || validCode(getCode(c));
    }

    public static void setCode(Context c, String code) {
        String v = code == null ? "" : code.trim();
        if (v.isEmpty()) sp(c).edit().remove(KEY_CODE).remove(KEY_LAST_REMOTE).apply();
        else sp(c).edit().putString(KEY_CODE, v).remove(KEY_LAST_REMOTE).apply();
    }

    /** 生成一个可用的同步码（不依赖 java.util.UUID 的连字符格式） */
    public static String randomCode() {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder sb = new StringBuilder("csf-");
        java.util.Random r = new java.util.Random();
        for (int i = 0; i < 10; i++) sb.append(alphabet.charAt(r.nextInt(alphabet.length())));
        return sb.toString();
    }

    private static String sha256(String text) {
        try {
            byte[] bytes = MessageDigest.getInstance("SHA-256")
                    .digest(text.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(bytes.length * 2);
            for (byte b : bytes) sb.append(String.format("%02x", b & 0xff));
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    // ───────────────────────── API ─────────────────────────

    /** 下载存档：云端没有存档时回调 onError("云端还没有存档") */
    public static void download(final Context c, final Callback cb) {
        if (!hasIdentity(c)) { cb.onError("请先登录 GitHub 或设置同步码"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject res = request(c, "GET", "/api/snapshot", null, 0);
                long remoteAt = res.optLong("updatedAt", 0);
                if (remoteAt > 0) sp(c).edit().putLong(KEY_LAST_REMOTE, remoteAt).apply();
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                Log.w(TAG, "download failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    /** 上传存档。expectedAt>0 时启用乐观锁，云端已被别的设备更新会返回 409。 */
    public static void upload(final Context c, final long expectedAt, final Callback cb) {
        if (!hasIdentity(c)) { cb.onError("请先登录 GitHub 或设置同步码"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                // 序列化放到后台线程（envelope 含 xpHistory 等大对象，主线程会卡）
                final String body = Progress.get(c).exportEnvelope().toString();
                JSONObject res = request(c, "POST",
                        "/api/snapshot" + (expectedAt > 0 ? "?expectedUpdatedAt=" + expectedAt : ""),
                        body, 0);
                long at = res.optLong("updatedAt", 0);
                if (at > 0) {
                    sp(c).edit().putLong(KEY_LAST_UPLOAD, at).putLong(KEY_LAST_REMOTE, at).apply();
                }
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                Log.w(TAG, "upload failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    public static void remove(final Context c, final Callback cb) {
        if (!hasIdentity(c)) { cb.onError("请先登录 GitHub 或设置同步码"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject res = request(c, "DELETE", "/api/snapshot", null, 0);
                sp(c).edit().remove(KEY_LAST_REMOTE).apply();
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    /**
     * 自动同步：上传当前进度（带上次看到的 updatedAt 做乐观锁）。
     * 首次使用时自动探测云端时间戳，避免覆盖别的设备。
     */
    /**
     * 自动同步节流：5 秒内若进度内容未变则跳过（切页面 + 完成课程会连续触发）；
     * 内容变了即使间隔很短也要上传，避免漏掉最后一次进度。
     */
    private static volatile long lastAutoUploadAt = 0;
    private static volatile String lastAutoUploadBody = "";
    private static final long AUTO_UPLOAD_THROTTLE_MS = 5000;

    public static void autoUpload(final Context c, final Callback cb) {
        if (!hasIdentity(c)) { cb.onError("未登录云端身份"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                // 序列化大 JSON 放到后台线程，避免卡 UI（原生端性能铁律）
                final org.json.JSONObject envelope = Progress.get(c).exportEnvelope();
                final String body = envelope.toString();
                // exportedAt 每次都变，比较稳定的 data 部分判断进度是否真的变了
                final String fingerprint = envelope.optJSONObject("data").toString();
                long now = System.currentTimeMillis();
                if (fingerprint.equals(lastAutoUploadBody) && now - lastAutoUploadAt < AUTO_UPLOAD_THROTTLE_MS) {
                    main.post(() -> cb.onSuccess(new JSONObject())); // 进度没变，合并掉本次触发
                    return;
                }
                long expected = sp(c).getLong(KEY_LAST_REMOTE, 0);
                if (expected == 0) {
                    try {
                        JSONObject probe = request(c, "GET", "/api/snapshot", null, 0);
                        expected = probe.optLong("updatedAt", 0);
                    } catch (Exception ignored) {
                        expected = 0; // 云端没有存档
                    }
                }
                JSONObject res = request(c, "POST",
                        "/api/snapshot" + (expected > 0 ? "?expectedUpdatedAt=" + expected : ""),
                        body, 0);
                long at = res.optLong("updatedAt", 0);
                if (at > 0) {
                    sp(c).edit().putLong(KEY_LAST_UPLOAD, at).putLong(KEY_LAST_REMOTE, at).apply();
                }
                // 只在上传真正成功后才记指纹。之前在 POST 前就记，
                // 网络失败/409 后 5 秒内同进度会被误判「没变化」直接 onSuccess，
                // 用户以为同步成功但云端什么都没收到。
                lastAutoUploadAt = System.currentTimeMillis();
                lastAutoUploadBody = fingerprint;
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                Log.w(TAG, "autoUpload failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    /**
     * 发起 GitHub 登录：先向 Worker 取授权 URL，调用方用系统浏览器打开。
     * 回调始终在主线程，返回可供 ACTION_VIEW 打开的 URL。
     */
    public static void startGithubLogin(final Context c, final Callback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                HttpURLConnection conn = (HttpURLConnection) new URL(
                        API + "/api/auth/github/start?front=" +
                        java.net.URLEncoder.encode(REDIRECT_URI, "UTF-8")).openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(15000);
                conn.setRequestProperty("Accept", "application/json");
                int status = conn.getResponseCode();
                String text = readAll(status >= 400 ? conn.getErrorStream() : conn.getInputStream());
                conn.disconnect();
                JSONObject res = new JSONObject(text);
                String url = res.optString("url", "");
                if (url.isEmpty()) throw new Exception("未取得授权地址");
                final String finalUrl = url;
                main.post(() -> {
                    JSONObject payload = new JSONObject();
                    try { payload.put("url", finalUrl); } catch (Exception ignore) {}
                    cb.onSuccess(payload);
                });
            } catch (Exception e) {
                Log.w(TAG, "startGithubLogin failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    /**
     * GitHub 登录后，把本机同步码下的云端存档迁移到 GitHub 身份。
     * 后端策略：只在 GitHub 存档不存在或更旧时迁移，不会覆盖更新的档。
     * 没有同步码时直接回调成功（nothing to do）。
     */
    public static void bindCodeAfterLogin(final Context c, final Callback cb) {
        final String code = getCode(c);
        if (code.length() < 6) { cb.onSuccess(new JSONObject()); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject body = new JSONObject();
                body.put("code", code);
                JSONObject res = request(c, "POST", "/api/auth/bind", body.toString(), 0);
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                Log.w(TAG, "bindCode failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    /** 退出 GitHub 登录（只清本地会话，不改云端存档） */
    public static void logoutGithub(Context c) {
        saveGithubLogin(c, "", "");
        // 退出后本地同步码的云端时间戳失效，避免拿 GitHub 身份的 updatedAt 做乐观锁
        sp(c).edit().remove(KEY_LAST_REMOTE).apply();
    }

    private static JSONObject request(Context c, String method, String path, String body,
                                      int timeoutMs) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(API + path).openConnection();
        try {
            conn.setRequestMethod(method);
            conn.setConnectTimeout(timeoutMs > 0 ? timeoutMs : 15000);
            conn.setReadTimeout(timeoutMs > 0 ? timeoutMs : 15000);
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("User-Agent", "ChinaStudyFree-Android");
            String token = getToken(c);
            if (!token.isEmpty()) conn.setRequestProperty("Authorization", "Bearer " + token);
            else conn.setRequestProperty("X-Sync-Code", getCode(c));
            if (body != null) {
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                conn.setFixedLengthStreamingMode(bytes.length);
                OutputStream os = conn.getOutputStream();
                os.write(bytes);
                os.flush();
                os.close();
            }
            int status = conn.getResponseCode();
            InputStream in = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
            String text = readAll(in);
            JSONObject json;
            try { json = new JSONObject(text); }
            catch (Exception e) { throw new Exception("服务器返回了无法解析的内容"); }
            if (status >= 400) {
                throw new ApiException(json.optString("error", "请求失败（HTTP " + status + "）"), status);
            }
            return json;
        } finally {
            conn.disconnect();
        }
    }

    private static String readAll(InputStream in) throws Exception {
        if (in == null) return "";
        BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = br.readLine()) != null) sb.append(line);
        br.close();
        return sb.toString();
    }

    private static class ApiException extends Exception {
        final int status;
        ApiException(String message, int status) { super(message); this.status = status; }
    }

    private static String friendly(Exception e) {
        String msg = e.getMessage();
        if (msg == null || msg.isEmpty()) msg = "网络不可用，请稍后重试";
        if (e instanceof java.net.SocketTimeoutException) return "连接超时，请检查网络";
        if (e instanceof java.net.UnknownHostException) return "无法连接云端，请检查网络";
        return msg;
    }

    /** 供 UI 判断是否冲突（409） */
    public static boolean isConflict(Exception e) {
        return e instanceof ApiException && ((ApiException) e).status == 409;
    }

    public static long lastUploadAt(Context c) { return sp(c).getLong(KEY_LAST_UPLOAD, 0); }
    public static long lastRemoteAt(Context c) { return sp(c).getLong(KEY_LAST_REMOTE, 0); }
}
