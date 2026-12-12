package com.chinastudyfree.app;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 从 APK 内置 assets 读取教材数据；纯 org.json，零第三方解析库。 */
public final class Data {
    private Data() {}

    private static JSONObject INDEX;
    /**
     * 教材 JSON 缓存。解析后的 org.json 对象树内存占用约为原文的 10~20 倍，
     * 148 本全驻留会到 40~80MB（低端机 OOM），故用 LRU 只留最近 12 本。
     */
    private static final Map<String, JSONObject> BOOK_CACHE =
            new LinkedHashMap<String, JSONObject>(16, 0.75f, true) {
                @Override protected boolean removeEldestEntry(Map.Entry<String, JSONObject> eldest) {
                    return size() > 12;
                }
            };
    /** index.json 里 books 的 id → 摘要，避免每次线性扫 148 条 */
    private static Map<String, JSONObject> BOOK_META;
    /**
     * 扁平课时列表缓存，避免每次重建大数组。
     * 与 BOOK_CACHE 同样限制 12 本——148 本全展开会累积数十 MB，低端机 OOM 风险。
     */
    private static final Map<String, List<JSONObject>> FLAT_CACHE =
            new LinkedHashMap<String, List<JSONObject>>(16, 0.75f, true) {
                @Override protected boolean removeEldestEntry(Map.Entry<String, List<JSONObject>> eldest) {
                    return size() > 12;
                }
            };

    public static synchronized JSONObject index(Context c) {
        if (INDEX == null) INDEX = read(c, "data/index.json");
        return INDEX;
    }

    public static synchronized JSONObject book(Context c, String id) {
        JSONObject b = BOOK_CACHE.get(id);
        if (b == null) {
            b = read(c, "data/books/" + id + ".json");
            BOOK_CACHE.put(id, b);
        }
        return b;
    }

    /**
     * 内存压力下释放教材缓存。
     * 解析后的 JSON 对象树内存占用约为原文的 10~20 倍，低端机在后台任务多时
     * 可能被系统回收；主动清空可降低被 OOM Kill 的概率（数据可随时重新解析）。
     */
    public static synchronized void trimCaches() {
        BOOK_CACHE.clear();
        FLAT_CACHE.clear();
        BOOK_META = null;
    }

    /** 当前缓存的教材本数（供设置页展示） */
    public static synchronized int cachedBookCount() {
        return BOOK_CACHE.size();
    }

    public static JSONArray arr(JSONObject o, String key) {
        JSONArray a = (o == null) ? null : o.optJSONArray(key);
        return (a == null) ? new JSONArray() : a;
    }

    public static String s(JSONObject o, String key) {
        return (o == null) ? "" : o.optString(key, "");
    }

    public static int i(JSONObject o, String key) {
        return (o == null) ? 0 : o.optInt(key, 0);
    }

    /** 按 id 找教材摘要（index.json 里的那一条） */
    public static JSONObject findBookMeta(Context c, String id) {
        if (BOOK_META == null) {
            BOOK_META = new HashMap<>();
            JSONArray books = arr(index(c), "books");
            for (int k = 0; k < books.length(); k++) {
                JSONObject b = books.optJSONObject(k);
                if (b != null) BOOK_META.put(s(b, "id"), b);
            }
        }
        return BOOK_META.get(id);
    }

    /** 该年级的教材列表 */
    public static List<JSONObject> booksOfGrade(Context c, int grade) {
        List<JSONObject> out = new ArrayList<>();
        JSONArray books = arr(index(c), "books");
        for (int k = 0; k < books.length(); k++) {
            JSONObject b = books.optJSONObject(k);
            if (b != null && i(b, "grade") == grade) out.add(b);
        }
        return out;
    }

    /** 一本书内所有课程的扁平有序列表（带缓存，避免重复遍历整棵树） */
    public static List<JSONObject> flatLessons(Context c, String bookId) {
        List<JSONObject> cached = FLAT_CACHE.get(bookId);
        if (cached != null) return cached;
        List<JSONObject> out = new ArrayList<>();
        JSONArray units = arr(book(c, bookId), "units");
        for (int u = 0; u < units.length(); u++) {
            JSONArray lessons = arr(units.optJSONObject(u), "lessons");
            for (int k = 0; k < lessons.length(); k++) {
                JSONObject L = lessons.optJSONObject(k);
                if (L != null) out.add(L);
            }
        }
        // 淘汰统一交给 FLAT_CACHE 的 removeEldestEntry（LRU 12 本）。
        // 之前的 size()>8 全清会让 LRU 形同虚设：缓存到第 9 本就全丢，
        // 反复浏览教材时每次都重新解析整本 JSON。
        FLAT_CACHE.put(bookId, out);
        return out;
    }

    public static JSONObject findLesson(Context c, String bookId, String lessonId) {
        for (JSONObject L : flatLessons(c, bookId)) {
            if (lessonId.equals(s(L, "id"))) return L;
        }
        return null;
    }

    public static int questionCount(JSONObject lesson) {
        return lesson == null ? 0 : arr(lesson, "questions").length();
    }

    /**
     * 读取并解析 assets 中的 JSON。
     * 用 JSONTokener 流式解析，避免「ByteArrayOutputStream → String → JSONObject」
     * 三份拷贝（教材 JSON 最大 125KB，拷贝三份就是 375KB 的临时垃圾）。
     */
    private static JSONObject read(Context c, String path) {
        InputStream in = null;
        try {
            in = c.getAssets().open(path);
            // 直接按字符读进 StringBuilder，省掉原来「byte[] 累积 → 再 new String」的一次全量拷贝
            StringBuilder sb = new StringBuilder(1 << 16);
            try (java.io.InputStreamReader r = new java.io.InputStreamReader(in, StandardCharsets.UTF_8)) {
                char[] buf = new char[8192];
                int n;
                while ((n = r.read(buf)) > 0) sb.append(buf, 0, n);
            }
            Object v = new org.json.JSONTokener(sb.toString()).nextValue();
            return (v instanceof JSONObject) ? (JSONObject) v : new JSONObject();
        } catch (Exception e) {
            android.util.Log.e("csf-data", "read failed: " + path, e);
            return new JSONObject();
        } finally {
            if (in != null) try { in.close(); } catch (Exception ignored) {}
        }
    }
}
