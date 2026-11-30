package com.chinastudyfree.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * 检查更新（零第三方依赖）
 * ================================================================
 * - 查询 GitHub 最新 Release（api.github.com，与 TTS 源共用网络范式）；
 * - 当前版本取 PackageInfo.versionName，按 major.minor.patch 逐段比较；
 * - 找到安卓 APK 资产后，用 MirrorDownloader 的原站 + 镜像并发测速，
 *   走系统 DownloadManager 后台下载，完成后由用户点击通知安装
 *   （不申请 REQUEST_INSTALL_PACKAGES，保持最小权限）；
 * - 网络失败时给出「打开 Releases 页面」的兜底，不影响离线学习。
 *
 * 所有回调均在主线程。
 */
public final class UpdateManager {
    private UpdateManager() {}

    public static final String RELEASES_PAGE =
            "https://github.com/tanle-mtr/ChinaStudyFree/releases";
    private static final String APK_ASSET_PREFIX = "ChinaStudyFree-Android";

    public static class Info {
        public final String version;   // 去掉 v 前缀的版本号
        public final String tag;
        public final String apkUrl;
        public final String notes;
        public Info(String version, String tag, String apkUrl, String notes) {
            this.version = version; this.tag = tag; this.apkUrl = apkUrl; this.notes = notes;
        }
        public boolean newerThan(String current) {
            int[] a = parse(version), b = parse(current);
            for (int i = 0; i < 3; i++) {
                if (a[i] != b[i]) return a[i] > b[i];
            }
            return false;
        }
        private static int[] parse(String v) {
            int[] out = new int[]{0, 0, 0};
            if (v == null) return out;
            String[] parts = v.split("\\.");
            for (int i = 0; i < Math.min(3, parts.length); i++) {
                try { out[i] = Integer.parseInt(parts[i].replaceAll("[^0-9]", "")); }
                catch (Exception ignore) { out[i] = 0; }
            }
            return out;
        }
    }

    public interface Callback {
        void onResult(Info info, boolean hasUpdate, String currentVersion);
        void onError(String message);
    }

    /** 当前安装版本（如 3.3.0） */
    public static String currentVersion(Context ctx) {
        try {
            return ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "0.0.0";
        }
    }

    /** 查询最新 Release 并判断是否可更新 */
    public static void check(final Context ctx, final Callback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(MirrorDownloader.API_LATEST).openConnection();
                c.setRequestMethod("GET");
                c.setConnectTimeout(8000);
                c.setReadTimeout(12000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("User-Agent", "ChinaStudyFree-Android");
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) {
                    final int cc = code;
                    main.post(() -> cb.onError("GitHub 返回 HTTP " + cc));
                    c.disconnect();
                    return;
                }
                String body;
                try (InputStream in = c.getInputStream()) {
                    ByteArrayOutputStream bos = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
                    body = bos.toString("UTF-8");
                }
                c.disconnect();

                JSONObject rel = new JSONObject(body);
                String tag = rel.optString("tag_name", "");
                String version = tag.startsWith("v") ? tag.substring(1) : tag;
                String notes = rel.optString("body", "");
                if (notes.length() > 300) notes = notes.substring(0, 300) + "…";

                // 优先精确匹配固定名，其次匹配带版本号的原生 APK 名
                String apkUrl = "";
                JSONArray assets = rel.optJSONArray("assets");
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        JSONObject a = assets.optJSONObject(i);
                        if (a == null) continue;
                        String name = a.optString("name", "");
                        if (name.equals(MirrorDownloader.APK_ASSET) ||
                            (name.startsWith(APK_ASSET_PREFIX) && name.endsWith(".apk"))) {
                            apkUrl = a.optString("browser_download_url", "");
                            break;
                        }
                    }
                }
                if (apkUrl.isEmpty()) {
                    main.post(() -> cb.onError("最新版本没有可下载的安卓安装包，请前往 Releases 页面"));
                    return;
                }
                final Info info = new Info(version, tag, apkUrl, notes);
                final String current = currentVersion(ctx);
                final boolean hasUpdate = info.newerThan(current);
                main.post(() -> cb.onResult(info, hasUpdate, current));
            } catch (Exception e) {
                String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                main.post(() -> cb.onError("检查更新失败：" + m));
            }
        }, "check-update").start();
    }

    /**
     * 用原站 + 镜像测速后，把 APK 交给系统下载器后台下载。
     * 完成后通知栏点击即可安装，无需应用内安装权限。
     */
    public static void download(final Context ctx, final Info info,
                                final MirrorDownloader.SpeedCallback progress) {
        MirrorDownloader.pickFastest(info.apkUrl, new MirrorDownloader.SpeedCallback() {
            @Override public void onProgress(String m) { if (progress != null) progress.onProgress(m); }
            @Override public void onDone(String mirror, long ms) {
                String file = "ChinaStudyFree-" + info.version + ".apk";
                long id = MirrorDownloader.startBackgroundDownload(ctx, mirror, info.apkUrl,
                        file, "版本 " + info.version);
                if (progress != null) {
                    progress.onProgress(id > 0
                            ? "已转入后台下载，完成后点通知安装"
                            : "后台下载不可用，请打开 Releases 页面手动下载");
                }
            }
        });
    }

    /** 打开 Releases 页面（网络失败时的兜底入口） */
    public static void openReleases(Context ctx) {
        try {
            ctx.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(RELEASES_PAGE))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignore) { /* 没有浏览器时静默 */ }
    }
}
