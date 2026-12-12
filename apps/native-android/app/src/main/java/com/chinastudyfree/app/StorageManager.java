package com.chinastudyfree.app;

import android.content.Context;
import android.content.SharedPreferences;

import java.io.File;
import java.text.DecimalFormat;

/**
 * 存储与缓存管理：统计应用各类占用，并提供分级清理能力。
 *
 * 设计原则：
 *  - 「缓存」= 可随时重新生成的东西（下载临时包、离线语音包、AI 问答缓存、日志）
 *  - 「数据」= 用户的学习成果（进度、宝石、连胜、错题本）——清理缓存绝不碰它
 *  - 全部统计与删除都放在后台线程，避免主线程 IO 卡顿
 */
public final class StorageManager {

    private StorageManager() {}

    /** 单类占用的统计结果 */
    public static class Entry {
        public final String key;        // 机器可读标识
        public final String label;      // 展示名
        public final long bytes;        // 占用字节
        public final boolean clearable; // 是否可一键清理
        public final String note;       // 补充说明

        Entry(String key, String label, long bytes, boolean clearable, String note) {
            this.key = key;
            this.label = label;
            this.bytes = bytes;
            this.clearable = clearable;
            this.note = note;
        }
    }

    /** 各类别 key */
    public static final String K_OFFLINE_AUDIO = "offlineAudio";   // 已安装的离线语音包
    public static final String K_DOWNLOAD_TMP = "downloadTmp";     // 下载中的压缩包 / 临时分片
    public static final String K_AI_CACHE    = "aiCache";         // AI 问答结果缓存
    public static final String K_LOGS        = "logs";            // 运行日志
    public static final String K_PROGRESS    = "progress";        // 学习进度（不可清）
    public static final String K_TOTAL       = "total";           // 应用总占用

    // ───────────────────────── 统计 ─────────────────────────

    /** 统计全部类别（会遍历目录，可能较慢，务必在后台线程调用） */
    public static Entry[] survey(Context c) {
        File files = c.getFilesDir();
        File cache = c.getCacheDir();

        long audio = dirSize(new File(files, "offline-audio"));
        // cache 下还有 ai/ 与 logs/，它们各自单独统计。这里必须排除，
        // 否则「下载临时文件」会把 AI 缓存和日志重复算一遍。
        long tmp = dirSize(new File(files, "offline")) + dirSizeExcept(cache, "ai", "logs");
        long ai = dirSize(new File(cache, "ai")) + dirSize(new File(files, "ai-cache"));
        long logs = dirSize(new File(cache, "logs")) + dirSize(new File(files, "logs"));
        long progress = prefsSize(c);

        // 内置教材属于 APK 体积，不计入可清理缓存，但计入总占用提示
        Entry[] es = new Entry[]{
                new Entry(K_OFFLINE_AUDIO, "离线语音包", audio, true,
                        audio > 0 ? "已安装，可完全离线朗读" : "未安装（朗读走在线，需要联网）"),
                new Entry(K_DOWNLOAD_TMP, "下载临时文件", tmp, true,
                        tmp > 0 ? "可安全删除，需要时会重新下载" : "暂无残留"),
                new Entry(K_AI_CACHE, "AI 问答缓存", ai, true,
                        ai > 0 ? "清理后下次提问会重新请求" : "暂无缓存"),
                new Entry(K_LOGS, "运行日志", logs, true,
                        logs > 0 ? "仅用于排查问题，可安全删除" : "暂无日志"),
                new Entry(K_PROGRESS, "学习进度数据", progress, false,
                        "进度、宝石、连胜、错题本 —— 清理缓存不会影响这里")
        };
        return es;
    }

    /** 所有可清理项的合计字节数 */
    public static long clearableBytes(Context c) {
        long sum = 0;
        for (Entry e : survey(c)) {
            if (e.clearable) sum += e.bytes;
        }
        return sum;
    }

    // ───────────────────────── 清理 ─────────────────────────

    /** 清理指定类别；返回实际释放的字节数 */
    public static long clear(Context c, String key) {
        File files = c.getFilesDir();
        File cache = c.getCacheDir();
        long before = 0, after = 0;

        if (K_OFFLINE_AUDIO.equals(key)) {
            File d = new File(files, "offline-audio");
            before = dirSize(d);
            deleteTree(d);
            after = dirSize(d);
            // 标记为「未安装」
            Progress.get(c).setOfflineTtsReady(false);
        } else if (K_DOWNLOAD_TMP.equals(key)) {
            File a = new File(files, "offline");
            before = dirSize(a) + dirSizeExcept(cache, "ai", "logs");
            // 只删已下载的包与分片；cache/ai 与 cache/logs 属于其它分类，不能顺手删掉
            deleteChildren(a);
            deleteChildrenExcept(cache, "ai", "logs");
            after = dirSize(a) + dirSizeExcept(cache, "ai", "logs");
        } else if (K_AI_CACHE.equals(key)) {
            File a = new File(cache, "ai");
            File b = new File(files, "ai-cache");
            before = dirSize(a) + dirSize(b);
            deleteTree(a); deleteTree(b);
            after = dirSize(a) + dirSize(b);
        } else if (K_LOGS.equals(key)) {
            File a = new File(cache, "logs");
            File b = new File(files, "logs");
            before = dirSize(a) + dirSize(b);
            deleteTree(a); deleteTree(b);
            after = dirSize(a) + dirSize(b);
        }
        return Math.max(0, before - after);
    }

    /** 一键清理所有可清理项；返回释放字节数 */
    public static long clearAll(Context c) {
        long freed = 0;
        freed += clear(c, K_OFFLINE_AUDIO);
        freed += clear(c, K_DOWNLOAD_TMP);
        freed += clear(c, K_AI_CACHE);
        freed += clear(c, K_LOGS);
        return freed;
    }

    // ───────────────────────── 工具 ─────────────────────────

    /** 人类可读的体积文案 */
    public static String humanSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        DecimalFormat df = new DecimalFormat("#.##");
        if (bytes < 1024 * 1024) return df.format(bytes / 1024.0) + " KB";
        if (bytes < 1024L * 1024 * 1024) return df.format(bytes / (1024.0 * 1024)) + " MB";
        return df.format(bytes / (1024.0 * 1024 * 1024)) + " GB";
    }

    /** 递归统计目录占用（字节） */
    public static long dirSize(File d) {
        if (d == null || !d.exists()) return 0;
        if (d.isFile()) return d.length();
        File[] fs = d.listFiles();
        if (fs == null) return 0;
        long sum = 0;
        for (File f : fs) sum += dirSize(f);
        return sum;
    }

    /** 统计目录大小，跳过指定名字的子目录（用于分类互斥） */
    private static long dirSizeExcept(File d, String... excluded) {
        if (d == null || !d.exists()) return 0;
        if (d.isFile()) return d.length();
        File[] fs = d.listFiles();
        if (fs == null) return 0;
        long sum = 0;
        for (File f : fs) {
            boolean skip = false;
            for (String e : excluded) if (e.equals(f.getName())) { skip = true; break; }
            if (!skip) sum += dirSize(f);
        }
        return sum;
    }

    /** 删除目录内容，保留指定名字的子目录 */
    private static void deleteChildrenExcept(File d, String... excluded) {
        if (d == null || !d.exists()) return;
        File[] fs = d.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            boolean skip = false;
            for (String e : excluded) if (e.equals(f.getName())) { skip = true; break; }
            if (!skip) deleteTree(f);
        }
    }

    /** 删除目录及其全部内容 */
    public static void deleteTree(File d) {
        if (d == null || !d.exists()) return;
        if (d.isFile()) { d.delete(); return; }
        File[] fs = d.listFiles();
        if (fs != null) for (File f : fs) deleteTree(f);
        d.delete();
    }

    /** 只删目录下的内容，保留目录本身 */
    public static void deleteChildren(File d) {
        if (d == null || !d.exists()) return;
        File[] fs = d.listFiles();
        if (fs != null) for (File f : fs) deleteTree(f);
    }

    /** SharedPreferences 占用（学习进度 JSON 的体积） */
    private static long prefsSize(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences(
                    Progress.PREFS_NAME, Context.MODE_PRIVATE);
            String all = sp.getString(Progress.PREFS_KEY, "");
            return all == null ? 0 : all.length() * 2; // UTF-16
        } catch (Exception e) {
            return 0;
        }
    }
}
