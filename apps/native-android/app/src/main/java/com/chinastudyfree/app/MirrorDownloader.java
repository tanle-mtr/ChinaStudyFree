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

    /** 镜像站列表：前缀拼在原始 https://github.com/... 链接之前 */
    private static final String[] MIRRORS = {
        "",                       // GitHub 原站
        "https://ghfast.top/",    // 国内常用加速
        "https://gh-proxy.com/",
        "https://ghproxy.net/",
    };

    public interface SpeedCallback {
        void onProgress(String message);
        void onDone(String chosenMirror, long latencyMs);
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
            final List<Result> results = new ArrayList<>();
            CountDownLatch latch = new CountDownLatch(MIRRORS.length);
            for (final String prefix : MIRRORS) {
                new Thread(() -> {
                    long t0 = System.currentTimeMillis();
                    int code = -1;
                    try {
                        HttpURLConnection c = (HttpURLConnection) new URL(prefix + originUrl).openConnection();
                        c.setRequestMethod("HEAD");
                        c.setConnectTimeout(6000);
                        c.setReadTimeout(6000);
                        c.setInstanceFollowRedirects(true);
                        code = c.getResponseCode();
                        c.disconnect();
                    } catch (Exception ignore) {}
                    if (code >= 200 && code < 400) {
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

    // ==================== 后台下载（系统 DownloadManager）====================
    /** 用系统下载器后台下载，返回任务 id；进度可轮询 queryProgress */
    public static long startBackgroundDownload(Context ctx, String mirrorPrefix, String originUrl,
                                               String fileName) {
        try {
            DownloadManager dm = (DownloadManager) ctx.getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm == null) return -1;
            Uri uri = Uri.parse(mirrorPrefix + originUrl);
            DownloadManager.Request req = new DownloadManager.Request(uri);
            req.setTitle("聪聪学堂 · 离线语音包");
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
                                if (code != 206 && code != 200) { failed.incrementAndGet(); c.disconnect(); return; }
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
                        main.post(() -> cb.onError("并行下载失败 " + failed.get() + " 个分块，请重试"));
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
