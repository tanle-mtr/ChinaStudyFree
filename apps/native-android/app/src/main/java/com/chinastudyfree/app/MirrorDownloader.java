package com.chinastudyfree.app;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;

import java.io.File;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

/**
 * GitHub Release 下载器：
 *   1) 对原站 + 多个国内镜像并发测速，选最快可用站点；
 *   2) 下载支持两种模式：
 *      - 后台下载：走系统 DownloadManager（离开界面继续下、可暂停、失败自动重试）；
 *      - 多路并行：自研分块 Range 并行下载，最多 256 路同时进行。
 *
 * 零第三方依赖，仅用 JDK / Android framework。回调在主线程。
 */
public final class MirrorDownloader {
    private MirrorDownloader() {}

    /** 并行路数上限（按需求：最高 256 路） */
    public static final int MAX_PARALLEL = 256;

    /** 发行资产固定名（ASCII，GitHub 会剥离非 ASCII 文件名） */
    public static final String TTS_ASSET = "ChinaStudyFree-Offline-TTS.zip";
    public static final String APK_ASSET = "ChinaStudyFree-Android-release.apk";
    /** GitHub 永久链接：始终指向最新 Release 的同名资产，不必在客户端写死版本号 */
    public static final String TTS_URL =
            "https://github.com/tanle-mtr/ChinaStudyFree/releases/latest/download/" + TTS_ASSET;
    public static final String API_LATEST =
            "https://api.github.com/repos/tanle-mtr/ChinaStudyFree/releases/latest";

    /** 镜像站列表：前缀拼在原始 https://github.com/... 链接之前 */
    private static final String[] MIRRORS = {
        "",                          // GitHub 原站
        "https://ghfast.top/",
        "https://gh-proxy.com/",
        "https://ghproxy.net/",
        "https://ghproxy.cc/",
        "https://github.moeyy.xyz/",
        "https://hub.gitmirror.com/",
    };

    /** 供更新器复用同一份镜像列表（原站优先，逐个容错） */
    public static String[] mirrors() { return MIRRORS.clone(); }

    public interface SpeedCallback {
        void onProgress(String message);
        void onDone(String chosenMirror, long latencyMs);
    }

    /** 动态解析最新 Release 中指定资产的直链（避免把版本号/资产写死在客户端） */
    public interface UrlCallback {
        void onDone(String url);
        void onError(String message);
    }

    public interface DownloadCallback {
        void onProgress(int percent);
        void onDone(File file);
        void onError(String message);
    }

    // ==================== 测速 ====================
    public static void pickFastest(final String originUrl, final SpeedCallback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            // 7 个测速线程并发写入；8s 超时后主线程还会 sort，必须用线程安全集合，
            // 否则 ArrayList 扩容时并发 add 会丢结果甚至数组越界。
            final List<Result> results = new CopyOnWriteArrayList<>();
            CountDownLatch latch = new CountDownLatch(MIRRORS.length);
            for (final String prefix : MIRRORS) {
                new Thread(() -> {
                    long t0 = System.currentTimeMillis();
                    boolean ok = false;
                    try {
                        HttpURLConnection c = (HttpURLConnection) new URL(prefix + originUrl).openConnection();
                        // 用 Range GET 而不是 HEAD：不少代理不支持 HEAD，
                        // 且 404 页面常被伪装成 200，必须校验真实响应头。
                        c.setRequestMethod("GET");
                        c.setRequestProperty("Range", "bytes=0-0");
                        c.setConnectTimeout(6000);
                        c.setReadTimeout(6000);
                        c.setInstanceFollowRedirects(true);
                        int code = c.getResponseCode();
                        String type = String.valueOf(c.getContentType());
                        long len = c.getContentLengthLong();
                        ok = (code == 200 || code == 206)
                                && len != 0
                                && !type.toLowerCase().contains("text/html");
                        c.disconnect();
                    } catch (Exception ignore) {}
                    if (ok) {
                        results.add(new Result(prefix, System.currentTimeMillis() - t0));
                    }
                    latch.countDown();
                }, "probe-" + (prefix.isEmpty() ? "github" : prefix.hashCode())).start();
            }
            try { latch.await(8, TimeUnit.SECONDS); } catch (InterruptedException ignore) {}

            final String chosen;
            final long latency;
            if (results.isEmpty()) {
                chosen = ""; latency = -1;
            } else {
                results.sort(Comparator.comparingLong(r -> r.ms));
                chosen = results.get(0).prefix;
                latency = results.get(0).ms;
            }
            final String label = chosen.isEmpty() ? "GitHub 原站" : chosen;
            main.post(() -> cb.onDone(chosen, latency));
            main.post(() -> cb.onProgress("测速完成：" + label
                    + (latency >= 0 ? "（" + latency + "ms）" : "（镜像均不可达，尝试原站）")));
        }, "mirror-probe").start();
    }

    /**
     * 从 GitHub API 查询最新 Release 中指定资产的直链。
     * 这样发版时不需要改客户端里的版本号（旧版写死 v3.2.0 导致资产不存在却无人发现）。
     * 回调在主线程；网络失败时 onError，由调用方决定是否回退到内置地址。
     */
    public static void resolveLatestAssetUrl(final String assetName, final UrlCallback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(API_LATEST).openConnection();
                c.setRequestMethod("GET");
                c.setConnectTimeout(8000);
                c.setReadTimeout(12000);
                c.setInstanceFollowRedirects(true);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("User-Agent", "ChinaStudyFree-Android");
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) {
                    final int cc = code;
                    main.post(() -> cb.onError("GitHub API 返回 HTTP " + cc));
                    c.disconnect();
                    return;
                }
                String body;
                try (java.io.InputStream in = c.getInputStream()) {
                    java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
                    body = bos.toString("UTF-8");
                }
                c.disconnect();
                org.json.JSONObject rel = new org.json.JSONObject(body);
                String tag = rel.optString("tag_name", "");
                org.json.JSONArray assets = rel.optJSONArray("assets");
                String found = null;
                if (assets != null) {
                    for (int i = 0; i < assets.length(); i++) {
                        org.json.JSONObject a = assets.optJSONObject(i);
                        if (a != null && assetName.equals(a.optString("name"))) {
                            found = a.optString("browser_download_url");
                            break;
                        }
                    }
                }
                final String url = found;
                final String t = tag;
                if (url == null || url.isEmpty()) {
                    main.post(() -> cb.onError("最新版本 " + t + " 没有资产 " + assetName));
                } else {
                    main.post(() -> cb.onDone(url));
                }
            } catch (Exception e) {
                String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                main.post(() -> cb.onError("查询最新版本失败：" + m));
            }
        }, "resolve-release-asset").start();
    }

    // ==================== 后台下载（系统 DownloadManager）====================
    /** 用系统下载器后台下载，返回任务 id；进度可轮询 queryProgress */
    public static long startBackgroundDownload(Context ctx, String mirrorPrefix, String originUrl,
                                               String fileName) {
        return startBackgroundDownload(ctx, mirrorPrefix, originUrl, fileName, "离线语音包");
    }

    /** 带自定义通知标题的后台下载（APK 更新等场景复用） */
    public static long startBackgroundDownload(Context ctx, String mirrorPrefix, String originUrl,
                                               String fileName, String title) {
        try {
            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return -1;
            Uri uri = Uri.parse(mirrorPrefix + originUrl);
            DownloadManager.Request req = new DownloadManager.Request(uri);
            req.setTitle("聪聪学堂 · " + title);
            req.setDescription("正在下载，可切到后台继续");
            req.setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
            req.setAllowedOverMetered(true);
            req.setAllowedOverRoaming(false);
            return dm.enqueue(req);
        } catch (Exception e) {
            return -1;
        }
    }

    /** 查询后台下载进度：返回 0-100，已完成返回 100，失败返回 -1 */
    public static int queryBackgroundProgress(Context ctx, long taskId) {
        try {
            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return -1;
            DownloadManager.Query q = new DownloadManager.Query().setFilterById(taskId);
            try (android.database.Cursor cur = dm.query(q)) {
                if (cur == null || !cur.moveToFirst()) return -1;
                int status = cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                if (status == DownloadManager.STATUS_SUCCESSFUL) return 100;
                if (status == DownloadManager.STATUS_FAILED) return -1;
                long total = cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                long sofar = cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                if (total <= 0) return 0;
                return (int) (sofar * 100 / total);
            }
        } catch (Exception e) {
            return -1;
        }
    }

    // ==================== 多路并行下载（最多 256 路）====================
    /**
     * 分块 Range 并行下载：把文件切成 N 块，N = min(256, 建议块数)，
     * 每块一个独立连接写到同一个 RandomAccessFile 的对应偏移。
     */
    public static void downloadParallel(final String mirrorPrefix, final String originUrl,
                                        final File dest, final int requestedParallel,
                                        final DownloadCallback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        final int parallel = Math.max(1, Math.min(MAX_PARALLEL, requestedParallel));
        new Thread(() -> {
            try {
                String url = mirrorPrefix + originUrl;
                HttpURLConnection head = (HttpURLConnection) new URL(url).openConnection();
                head.setRequestMethod("HEAD");
                head.setConnectTimeout(15000);
                head.setReadTimeout(15000);
                head.setInstanceFollowRedirects(true);
                long total = head.getContentLengthLong();
                head.disconnect();
                if (total <= 0) {
                    main.post(() -> cb.onError("无法获取文件大小，服务器未返回 Content-Length"));
                    return;
                }

                File parent = dest.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                try (RandomAccessFile raf = new RandomAccessFile(dest, "rw")) {
                    raf.setLength(total);
                    final int chunk = (int) Math.max(1, Math.min(8 * 1024 * 1024, (total + parallel - 1) / parallel));
                    final int chunks = (int) ((total + chunk - 1) / chunk);
                    final AtomicLong done = new AtomicLong(0);
                    ExecutorService pool = Executors.newFixedThreadPool(Math.min(parallel, chunks));
                    final java.util.concurrent.atomic.AtomicInteger failed = new java.util.concurrent.atomic.AtomicInteger();

                    for (int i = 0; i < chunks; i++) {
                        final long start = (long) i * chunk;
                        final long end = Math.min(total - 1, start + chunk - 1);
                        pool.execute(() -> {
                            try {
                                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                                c.setRequestMethod("GET");
                                c.setConnectTimeout(15000);
                                c.setReadTimeout(30000);
                                c.setInstanceFollowRedirects(true);
                                c.setRequestProperty("Range", "bytes=" + start + "-" + end);
                                int code = c.getResponseCode();
                                // Range 请求只接受 206。服务器返回 200 说明它忽略了 Range，
                                // 会把整份文件写进每个分块的 offset，最终文件必然损坏。
                                if (code != 206) { failed.incrementAndGet(); c.disconnect(); return; }
                                try (java.io.InputStream in = c.getInputStream();
                                     RandomAccessFile f = new RandomAccessFile(dest, "rw")) {
                                    f.seek(start);
                                    byte[] buf = new byte[32768];
                                    int n;
                                    while ((n = in.read(buf)) > 0) {
                                        f.write(buf, 0, n);
                                        long d = done.addAndGet(n);
                                        final int pct = (int) (d * 100 / total);
                                        main.post(() -> cb.onProgress(pct));
                                    }
                                }
                                c.disconnect();
                            } catch (Exception e) {
                                failed.incrementAndGet();
                            }
                        });
                    }
                    pool.shutdown();
                    pool.awaitTermination(30, TimeUnit.MINUTES);
                    if (failed.get() > 0) {
                        // 服务器不支持 Range（或分块失败）→ 回退单线程下载。
                        // 单线程会从头覆盖 dest，不会留下并行写入的残片。
                        download(mirrorPrefix, originUrl, dest, cb);
                        return;
                    }
                }
                main.post(() -> cb.onDone(dest));
            } catch (Exception e) {
                String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                main.post(() -> cb.onError("下载失败：" + m));
            }
        }, "mirror-download-parallel").start();
    }

    /** 单线程下载（备用路径，服务器不支持 Range 时用） */
    public static void download(final String mirrorPrefix, final String originUrl,
                                final File dest, final DownloadCallback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(mirrorPrefix + originUrl).openConnection();
                c.setRequestMethod("GET");
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                c.setInstanceFollowRedirects(true);
                int code = c.getResponseCode();
                if (code < 200 || code >= 300) {
                    main.post(() -> cb.onError("下载失败：HTTP " + code));
                    return;
                }
                final long total = c.getContentLengthLong();
                File parent = dest.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                try (java.io.InputStream in = c.getInputStream();
                     java.io.FileOutputStream out = new java.io.FileOutputStream(dest)) {
                    byte[] buf = new byte[32768];
                    long d = 0; int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        d += n;
                        final int pct = total > 0 ? (int) (d * 100 / total) : -1;
                        if (pct >= 0) main.post(() -> cb.onProgress(pct));
                    }
                }
                c.disconnect();
                main.post(() -> cb.onDone(dest));
            } catch (Exception e) {
                String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                main.post(() -> cb.onError("下载失败：" + m));
            }
        }, "mirror-download").start();
    }

    private static final class Result {
        final String prefix; final long ms;
        Result(String prefix, long ms) { this.prefix = prefix; this.ms = ms; }
    }
}
