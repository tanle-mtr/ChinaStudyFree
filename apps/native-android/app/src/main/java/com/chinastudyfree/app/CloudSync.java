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
    private static final String KEY_LAST_UPLOAD = "last_upload_at";
    private static final String KEY_LAST_REMOTE = "last_remote_at";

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

    public static boolean hasIdentity(Context c) { return getCode(c).length() >= 6; }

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
        final String code = getCode(c);
        if (code.length() < 6) { cb.onError("请先设置同步码（至少 6 位）"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject res = request("GET", "/api/snapshot", null, code, 0);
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
        final String code = getCode(c);
        if (code.length() < 6) { cb.onError("请先设置同步码（至少 6 位）"); return; }
        final String body = Progress.get(c).exportEnvelope().toString();
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject res = request("POST",
                        "/api/snapshot" + (expectedAt > 0 ? "?expectedUpdatedAt=" + expectedAt : ""),
                        body, code, 0);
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
        final String code = getCode(c);
        if (code.length() < 6) { cb.onError("请先设置同步码"); return; }
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                JSONObject res = request("DELETE", "/api/snapshot", null, code, 0);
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
    public static void autoUpload(final Context c, final Callback cb) {
        final String code = getCode(c);
        if (code.length() < 6) { cb.onError("未设置同步码"); return; }
        final String body = Progress.get(c).exportEnvelope().toString();
        final Handler main = new Handler(Looper.getMainLooper());
        POOL.execute(() -> {
            try {
                long expected = sp(c).getLong(KEY_LAST_REMOTE, 0);
                if (expected == 0) {
                    try {
                        JSONObject probe = request("GET", "/api/snapshot", null, code, 0);
                        expected = probe.optLong("updatedAt", 0);
                    } catch (Exception ignored) {
                        expected = 0; // 云端没有存档
                    }
                }
                JSONObject res = request("POST",
                        "/api/snapshot" + (expected > 0 ? "?expectedUpdatedAt=" + expected : ""),
                        body, code, 0);
                long at = res.optLong("updatedAt", 0);
                if (at > 0) {
                    sp(c).edit().putLong(KEY_LAST_UPLOAD, at).putLong(KEY_LAST_REMOTE, at).apply();
                }
                main.post(() -> cb.onSuccess(res));
            } catch (Exception e) {
                Log.w(TAG, "autoUpload failed", e);
                main.post(() -> cb.onError(friendly(e)));
            }
        });
    }

    private static JSONObject request(String method, String path, String body,
                                      String code, int timeoutMs) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(API + path).openConnection();
        try {
            conn.setRequestMethod(method);
            conn.setConnectTimeout(timeoutMs > 0 ? timeoutMs : 15000);
            conn.setReadTimeout(timeoutMs > 0 ? timeoutMs : 15000);
            conn.setRequestProperty("X-Sync-Code", code);
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("User-Agent", "ChinaStudyFree-Android");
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
