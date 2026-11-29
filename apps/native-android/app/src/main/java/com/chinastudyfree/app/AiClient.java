package com.chinastudyfree.app;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * 轻量 AI 客户端：直连 OpenAI 兼容网关（Kilo / OpenCode / 自定义），零第三方依赖。
 * 仅在用户于引导/设置里配置后才会调用；未配置（none）时直接回调错误，不发任何网络请求。
 */
public final class AiClient {
    private AiClient() {}

    public interface Callback {
        void onResult(String text);
        void onError(String message);
    }

    /**
     * 讲解一道题。回调始终在主线程。
     */
    public static void explain(final android.content.Context ctx, final String question,
                               final String answer, final String explanation, final Callback cb) {
        final Progress P = Progress.get(ctx);
        final String provider = P.getAiProvider();
        if ("none".equals(provider)) {
            cb.onError("尚未配置 AI；可到「我的 → 设置 → 重新查看引导」开启免费 AI");
            return;
        }
        final String base = P.getAiBaseUrl();
        final String key = P.getAiKey();
        final String model = P.getAiModel();
        if (base == null || base.isEmpty()) {
            cb.onError("AI 网关地址为空，请重新配置");
            return;
        }

        final Handler main = new Handler(Looper.getMainLooper());
        // 同一道题重复提问直接用缓存，省流量也省免费额度
        final String cacheKey = cacheKey(model, question, answer, explanation);
        final File cacheFile = cacheFile(ctx, cacheKey);
        if (cacheFile.exists() && cacheFile.length() > 0) {
            try {
                String cached = readFile(cacheFile);
                if (!cached.trim().isEmpty()) {
                    main.post(() -> cb.onResult(cached.trim()));
                    return;
                }
            } catch (Exception ignore) {
                // 缓存损坏则忽略，继续走网络
            }
        }
        new Thread(() -> {
            try {
                String prompt = "请用小学生能懂的话讲解这道题（不超过 120 字，中文）。\n"
                        + "题目：" + question + "\n正确答案：" + answer
                        + (explanation == null || explanation.isEmpty() ? "" : "\n参考解析：" + explanation)
                        + "\n只输出讲解文本，不要多余客套。";

                JSONObject body = new JSONObject();
                body.put("model", model == null || model.isEmpty() ? "kilo-auto/free" : model);
                JSONArray msgs = new JSONArray();
                JSONObject user = new JSONObject();
                user.put("role", "user");
                user.put("content", prompt);
                msgs.put(user);
                body.put("messages", msgs);
                body.put("temperature", 0.6);
                body.put("max_tokens", 300);

                String endpoint = base.endsWith("/") ? base + "chat/completions" : base + "/chat/completions";
                HttpURLConnection conn = (HttpURLConnection) new URL(endpoint).openConnection();
                conn.setRequestMethod("POST");
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setRequestProperty("Accept", "application/json");
                // Kilo 免费模型允许匿名访问（空 Key）；有 Key 则带上
                conn.setRequestProperty("Authorization", "Bearer " + (key == null ? "" : key));
                conn.setConnectTimeout(15000);
                conn.setReadTimeout(30000);
                conn.setDoOutput(true);
                byte[] payload = body.toString().getBytes(StandardCharsets.UTF_8);
                conn.setFixedLengthStreamingMode(payload.length);
                try (OutputStream os = conn.getOutputStream()) { os.write(payload); }

                int code = conn.getResponseCode();
                InputStream in = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
                String raw = readAll(in);
                conn.disconnect();

                if (code < 200 || code >= 300) {
                    final String msg = "AI 服务返回 " + code
                            + (code == 401 || code == 403 ? "（Key 无效或未授权）"
                               : code == 429 ? "（免费额度暂时用尽，请稍后再试）" : "");
                    main.post(() -> cb.onError(msg));
                    return;
                }

                JSONObject resp = new JSONObject(raw);
                JSONArray choices = resp.optJSONArray("choices");
                String text = "";
                if (choices != null && choices.length() > 0) {
                    JSONObject msgObj = choices.optJSONObject(0).optJSONObject("message");
                    if (msgObj != null) text = msgObj.optString("content", "");
                }
                final String result = text.trim();
                if (result.isEmpty()) main.post(() -> cb.onError("AI 返回为空，请稍后重试"));
                else {
                    writeCache(cacheFile, result);
                    main.post(() -> cb.onResult(result));
                }
            } catch (Exception e) {
                final String msg = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                main.post(() -> cb.onError("AI 调用失败：" + msg));
            }
        }, "csf-ai").start();
    }

    private static String readAll(InputStream in) throws Exception {
        if (in == null) return "";
        StringBuilder sb = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
        }
        return sb.toString();
    }

    // ───────────────────────── 磁盘缓存 ─────────────────────────

    /** AI 缓存目录（可被「设置 → 一键清理」清除） */
    private static File cacheDir(android.content.Context ctx) {
        File d = new File(ctx.getCacheDir(), "ai");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private static File cacheFile(android.content.Context ctx, String key) {
        return new File(cacheDir(ctx), key + ".txt");
    }

    /** 缓存键：模型 + 题目 + 答案 + 解析的哈希 */
    private static String cacheKey(String model, String question, String answer, String explanation) {
        String raw = (model == null ? "" : model) + "|"
                + (question == null ? "" : question) + "|"
                + (answer == null ? "" : answer) + "|"
                + (explanation == null ? "" : explanation);
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] d = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 16 && i < d.length; i++) sb.append(String.format("%02x", d[i]));
            return sb.toString();
        } catch (Exception e) {
            return String.valueOf(raw.hashCode());
        }
    }

    private static void writeCache(File file, String text) {
        try {
            File parent = file.getParentFile();
            if (parent != null && !parent.exists()) parent.mkdirs();
            try (FileOutputStream fos = new FileOutputStream(file)) {
                fos.write(text.getBytes(StandardCharsets.UTF_8));
            }
        } catch (Exception ignore) {
            // 缓存写失败不影响主流程
        }
    }

    /** 读文件（兼容 API 23，不用 java.nio.file） */
    private static String readFile(File f) throws Exception {
        try (FileInputStream fis = new FileInputStream(f);
             BufferedReader r = new BufferedReader(
                     new InputStreamReader(fis, StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            return sb.toString();
        }
    }
}
