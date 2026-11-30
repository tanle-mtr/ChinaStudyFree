package com.chinastudyfree.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * 离线语音包管理：把下载好的 zip 解压到应用私有目录，之后朗读完全离线。
 *
 * - 安装采用「多路并行解压」：把 zip 条目分片到多个线程同时写入，最多 256 路。
 * - 下载同样支持后台进行（见 MirrorDownloader），安装过程不阻塞 UI。
 */
public final class OfflineAudio {
    private OfflineAudio() {}

    /** 离线语音目录（应用私有，随应用卸载而删除） */
    public static File audioDir(Context c) {
        File d = new File(c.getFilesDir(), "offline-audio");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    public static boolean isReady(Context c) {
        File d = audioDir(c);
        File[] fs = d.listFiles();
        return fs != null && fs.length > 0;
    }

    public interface InstallCallback {
        void onResult(boolean ok);
    }

    /**
     * 解压安装离线语音包。多路并行（最多 256 线程池，按条目数自适应）。
     */
    public static void install(final Context ctx, final File zip, final InstallCallback cb) {
        final Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            boolean ok = false;
            try {
                ok = extractParallel(ctx, zip);
            } catch (Exception ignore) {
                ok = false;
            }
            final boolean result = ok;
            main.post(() -> cb.onResult(result));
        }, "offline-audio-install").start();
    }

    /** 并行解压：先扫描条目，再分片多线程写入 */
    private static boolean extractParallel(Context ctx, File zip) throws Exception {
        if (zip == null || !zip.exists()) return false;
        File target = audioDir(ctx);
        // 1) 扫描
        List<String> names = new ArrayList<>();
        try (ZipInputStream zin = new ZipInputStream(new java.io.FileInputStream(zip))) {
            ZipEntry e;
            while ((e = zin.getNextEntry()) != null) {
                if (e.isDirectory()) continue;
                String n = normalizeEntryName(e.getName());
                if (n == null) continue;
                names.add(n);
            }
        }
        if (names.isEmpty()) return false;

        // 2) 分片并行写入
        int workers = Math.min(256, Math.max(1, names.size()));
        ExecutorService pool = Executors.newFixedThreadPool(workers);
        final java.util.concurrent.atomic.AtomicInteger done = new java.util.concurrent.atomic.AtomicInteger();
        final java.util.concurrent.atomic.AtomicInteger failed = new java.util.concurrent.atomic.AtomicInteger();
        final boolean[] ok = {true};

        List<List<String>> shards = new ArrayList<>();
        for (int i = 0; i < workers; i++) shards.add(new ArrayList<>());
        for (int i = 0; i < names.size(); i++) shards.get(i % workers).add(names.get(i));

        for (List<String> shard : shards) {
            if (shard.isEmpty()) continue;
            pool.execute(() -> {
                try (ZipInputStream zin = new ZipInputStream(new java.io.FileInputStream(zip))) {
                    ZipEntry e;
                    while ((e = zin.getNextEntry()) != null) {
                        if (e.isDirectory()) continue;
                        String entryName = normalizeEntryName(e.getName());
                        if (entryName == null || !shard.contains(entryName)) continue;
                        File out = new File(target, entryName);
                        File parent = out.getParentFile();
                        if (parent != null && !parent.exists()) parent.mkdirs();
                        try (OutputStream os = new FileOutputStream(out)) {
                            byte[] buf = new byte[16384];
                            int n;
                            while ((n = zin.read(buf)) > 0) os.write(buf, 0, n);
                        }
                        done.incrementAndGet();
                    }
                } catch (Exception e) {
                    failed.incrementAndGet();
                }
            });
        }
        pool.shutdown();
        try { pool.awaitTermination(10, TimeUnit.MINUTES); } catch (InterruptedException ignore) {}
        ok[0] = done.get() == names.size() && failed.get() == 0;
        return ok[0];
    }

    /**
     * 统一 zip 条目名：去掉 "./" 与可能的 "offline-tts/" 顶层目录，
     * 同时严格防目录穿越（绝对路径 / ".." / Windows 盘符）。
     * 返回 null 表示该条目应跳过。
     */
    private static String normalizeEntryName(String raw) {
        if (raw == null) return null;
        String n = raw.replace('\\', '/').trim();
        while (n.startsWith("./")) n = n.substring(2);
        if (n.startsWith("offline-tts/")) n = n.substring("offline-tts/".length());
        if (n.isEmpty() || n.startsWith("/") || n.contains("..") || n.matches("^[A-Za-z]:.*")) return null;
        return n;
    }

    /** 按内容哈希（与 web 端 audioFor 规则一致：sha1(normalize(text))）查找本地音频 */
    public static File findByHash(Context c, String hash) {
        if (hash == null || hash.length() < 2) return null;
        File f = new File(audioDir(c), hash.substring(0, 2) + "/" + hash + ".opus");
        return f.exists() ? f : null;
    }
}
