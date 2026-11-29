package com.chinastudyfree.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.File;

/**
 * 首次启动引导（v3.2）：
 *   Step 1 赞助（微信二维码，强调完全自愿、不影响功能）
 *   Step 2 学段选择（小学 / 初中 / 高中 / 大学）
 *   Step 3 教材版本偏好（按学段列主流出版社，可选默认）
 *   Step 4 离线资源（解析已内置；可选下载离线 TTS 语音包，GitHub 镜像测速选最快）
 *   Step 5 AI 配置（Kilo Gateway 匿名免费 / OpenCode / 自定义 Key / 暂不配置）
 * 全部纯原生控件，零依赖。任何一步都可跳过；不下载离线语音且不配置 AI 时离线课程全可用。
 */
public class OnboardingActivity extends Activity {

    private static final int STEP_SPONSOR = 0, STEP_STAGE = 1, STEP_VERSION = 2,
            STEP_OFFLINE = 3, STEP_AI = 4;
    private static final int TOTAL_STEPS = 5;
    private int step = STEP_SPONSOR;
    private LinearLayout root;
    private Progress P;
    private String pickedStage = "primary";

    private static final String[] STAGES = {"primary", "middle", "high", "college"};
    private static final String[] STAGE_LABELS = {"小学", "初中", "高中", "大学"};
    private static final String[] STAGE_DESC = {"一年级 ~ 六年级", "七年级 ~ 九年级", "高一 ~ 高三", "大学通识与专业课"};

    /** 每个学段的常见出版社（与 core/publishers.ts 对齐）；第一项为默认 */
    private static final String[][] PUBLISHERS = {
        {"人教版 / 统编版（默认）", "北师大版", "苏教版", "沪教版", "外研版", "译林版"},
        {"人教版 / 统编版（默认）", "北师大版", "外研版", "沪教版", "译林版"},
        {"人教版（默认）", "北师大版", "外研版", "沪教版"},
        {"大学（教材按课程组织，无需选版本）"},
    };
    private static final String[][] PUBLISHER_IDS = {
        {"", "beishida", "sujiao", "hujiao", "waiyanshe", "yilin"},
        {"", "beishida", "waiyanshe", "hujiao", "yilin"},
        {"", "beishida", "waiyanshe", "hujiao"},
        {""},
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        P = Progress.get(this);
        pickedStage = P.getLastStage().isEmpty() ? "primary" : P.getLastStage();
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Ui.color(this, R.color.bgSoft));
        setContentView(root);
        render();
    }

    private void render() {
        root.removeAllViews();
        root.addView(header());
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(Ui.dp(this, 18), Ui.dp(this, 14), Ui.dp(this, 18), Ui.dp(this, 20));
        body.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(body);

        switch (step) {
            case STEP_SPONSOR: renderSponsor(body); break;
            case STEP_STAGE: renderStage(body); break;
            case STEP_VERSION: renderVersion(body); break;
            case STEP_OFFLINE: renderOffline(body); break;
            case STEP_AI: renderAi(body); break;
        }
        root.addView(footer());
    }

    private View header() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Ui.color(this, R.color.card));
        bar.setPadding(Ui.dp(this, 18), Ui.dp(this, 16), Ui.dp(this, 18), Ui.dp(this, 16));
        TextView t = Ui.tv(this, "欢迎使用聪聪学堂", 18, R.color.ink, true);
        t.setLayoutParams(Ui.lpWeight(1f));
        bar.addView(t);
        TextView stepText = Ui.tv(this, (step + 1) + " / " + TOTAL_STEPS, 13, R.color.inkLight, false);
        bar.addView(stepText);
        return bar;
    }

    private View footer() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Ui.color(this, R.color.card));
        bar.setPadding(Ui.dp(this, 18), Ui.dp(this, 12), Ui.dp(this, 18), Ui.dp(this, 12));
        TextView skip = Ui.ghostButton(this,
                step == STEP_AI ? "暂不配置" : (step == STEP_OFFLINE ? "跳过下载" : "跳过"), R.color.wolf);
        skip.setLayoutParams(Ui.lpWeight(1f));
        skip.setOnClickListener(v -> {
            if (step == STEP_AI) finishOnboarding("none", "", "", "kilo-auto/free");
            else { step++; render(); }
        });
        bar.addView(skip);
        bar.addView(Ui.hgap(this, 10));
        TextView next = Ui.button(this, step == STEP_AI ? "完成" : "下一步",
                R.color.primary, R.color.primaryDark, R.color.card, 16);
        next.setLayoutParams(Ui.lpWeight(1f));
        next.setOnClickListener(v -> onNext());
        bar.addView(next);
        return bar;
    }

    private void onNext() {
        switch (step) {
            case STEP_SPONSOR: step = STEP_STAGE; break;
            case STEP_STAGE: step = STEP_VERSION; break;
            case STEP_VERSION: step = STEP_OFFLINE; break;
            case STEP_OFFLINE: step = STEP_AI; break;
            case STEP_AI:
                String base = urlEdit == null ? "" : urlEdit.getText().toString().trim();
                String key = keyEdit == null ? "" : keyEdit.getText().toString().trim();
                if ("kilo".equals(aiChoice) && base.isEmpty()) base = "https://api.kilo.ai/api/gateway";
                if ("opencode".equals(aiChoice) && base.isEmpty()) base = "https://opencode.ai/zen/v1";
                String model = "kilo".equals(aiChoice) ? "kilo-auto/free"
                        : "opencode".equals(aiChoice) ? "deepseek-v4.1-flash-free" : "";
                finishOnboarding(aiChoice, base, key, model);
                return; // finishOnboarding 会 finish，不再 render
        }
        render();
    }

    private void finishOnboarding(String provider, String baseUrl, String key, String model) {
        P.setAiConfig(provider, baseUrl, key, model);
        P.setSelectedStage(pickedStage);
        P.setOnboardingDone(true);
        setResult(RESULT_OK);
        finish();
    }

    // ================= Step 1: 赞助 =================
    private void renderSponsor(LinearLayout body) {
        LinearLayout card = Ui.card(this, R.color.card, 18);
        TextView title = Ui.tv(this, "💛 请聪聪喝杯咖啡 ☕", 19, R.color.ink, true);
        title.setGravity(Gravity.CENTER);
        card.addView(title);
        card.addView(Ui.gap(this, 10));

        TextView desc = centered("聪聪学堂是完全免费、无广告、无内购的公益项目。\n"
                + "如果它对孩子的学习有帮助，欢迎自愿打赏 —— "
                + "打赏不影响任何功能，不设任何付费门槛。", 14, R.color.inkLight, false);
        card.addView(desc);
        card.addView(Ui.gap(this, 12));

        ImageView qr = new ImageView(this);
        qr.setImageResource(R.drawable.donate_wechat_qr);
        qr.setAdjustViewBounds(true);
        qr.setScaleType(ImageView.ScaleType.FIT_CENTER);
        int qrW = Ui.dp(this, 210), qrh = Ui.dp(this, 286);
        LinearLayout.LayoutParams qrlp = new LinearLayout.LayoutParams(qrW, qrh);
        qrlp.gravity = Gravity.CENTER;
        qr.setLayoutParams(qrlp);
        card.addView(qr);

        TextView tip = centered("微信扫码 · 自愿打赏 · 感谢每一份心意 ❤️", 13, R.color.brandDark, true);
        card.addView(Ui.gap(this, 8));
        card.addView(tip);
        body.addView(card);
    }

    // ================= Step 2: 学段 =================
    private void renderStage(LinearLayout body) {
        body.addView(Ui.section(this, "你的孩子现在读哪个学段？"));
        body.addView(Ui.gap(this, 4));
        TextView hint = Ui.tv(this, "选好后首页会优先推荐对应教材，随时可以再换。", 13, R.color.inkLight, false);
        body.addView(hint);
        body.addView(Ui.gap(this, 12));
        for (int i = 0; i < STAGES.length; i++) {
            final String id = STAGES[i];
            LinearLayout card = Ui.card(this, R.color.card, 14);
            card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                    Ui.color(this, id.equals(pickedStage) ? R.color.primary : R.color.line),
                    Ui.dp(this, id.equals(pickedStage) ? 3 : 2), Ui.dp(this, 14)));
            card.addView(Ui.tv(this, (id.equals(pickedStage) ? "✓ " : "") + STAGE_LABELS[i], 18, R.color.ink, true));
            card.addView(Ui.gap(this, 4));
            card.addView(Ui.tv(this, STAGE_DESC[i], 13, R.color.inkLight, false));
            card.setOnClickListener(v -> { pickedStage = id; render(); });
            body.addView(card);
        }
    }

    // ================= Step 3: 教材版本 =================
    private void renderVersion(LinearLayout body) {
        body.addView(Ui.section(this, "常用教材版本（可跳过）"));
        TextView hint = Ui.tv(this, "同一学科可能有多个出版社版本，这里先选常用的，之后在教材中心也能随时切换。",
                13, R.color.inkLight, false);
        body.addView(hint);
        body.addView(Ui.gap(this, 12));
        int idx = stageIndex(pickedStage);
        String[] labels = PUBLISHERS[idx];
        String[] ids = PUBLISHER_IDS[idx];
        for (int i = 0; i < labels.length; i++) {
            final String pid = ids[i];
            String subject = "default";
            boolean chosen = pid.equals(P.getSubjectVersion(pickedStage, subject));
            LinearLayout card = Ui.card(this, R.color.card, 12);
            card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                    Ui.color(this, chosen || (pid.isEmpty() && P.getSubjectVersion(pickedStage, subject).isEmpty())
                            ? R.color.primary : R.color.line),
                    Ui.dp(this, 2), Ui.dp(this, 12)));
            card.addView(Ui.tv(this, (i == 0 ? "🏫 " : "📖 ") + labels[i], 15, R.color.ink, true));
            card.setOnClickListener(v -> { P.setSubjectVersion(pickedStage, subject, pid); render(); });
            body.addView(card);
        }
    }

    // ================= Step 4: 离线资源 =================
    /** 离线语音包下载源（项目 Release 资产）。未发布时下载会给出友好提示。 */
    private static final String TTS_PACKAGE_URL =
            "https://github.com/tanle-mtr/ChinaStudyFree/releases/download/v3.2.0/ChinaStudyFree-Offline-TTS.zip";
    private static final String[] TTS_MIRROR_LABELS = {
        "GitHub 原站", "ghfast.top", "gh-proxy.com", "ghproxy.net"};
    private TextView offlineStatus;
    private boolean offlineTtsRequested = false;

    private void renderOffline(LinearLayout body) {
        // 1) 解析：已内置，无需下载
        LinearLayout expCard = Ui.card(this, R.color.card, 14);
        expCard.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.correct), Ui.dp(this, 2), Ui.dp(this, 14)));
        expCard.addView(Ui.tv(this, "✅ 题目解析已内置", 16, R.color.ink, true));
        expCard.addView(Ui.gap(this, 4));
        expCard.addView(Ui.tv(this, "13450 道题的讲解与解析全部打包在安装包内，离线也能看，无需下载。",
                13, R.color.inkLight, false));
        body.addView(expCard);
        body.addView(Ui.gap(this, 12));

        // 2) 离线语音包：可选下载
        body.addView(Ui.section(this, "离线语音包（可选）"));
        LinearLayout ttsCard = Ui.card(this, R.color.card, 14);
        ttsCard.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, offlineTtsRequested ? R.color.primary : R.color.line),
                Ui.dp(this, 2), Ui.dp(this, 14)));
        ttsCard.addView(Ui.tv(this, (offlineTtsRequested ? "● " : "○ ") + "下载离线语音包",
                16, R.color.ink, true));
        ttsCard.addView(Ui.gap(this, 4));
        ttsCard.addView(Ui.tv(this, "把题目朗读音频存到本机，完全离线也能听。（包较大，建议 Wi-Fi 下下载）",
                13, R.color.inkLight, false));
        ttsCard.addView(Ui.gap(this, 10));

        TextView download = Ui.button(this, offlineTtsRequested ? "✓ 已加入下载队列" : "测速并下载",
                R.color.primary, R.color.primaryDark, R.color.card, 15);
        download.setOnClickListener(v -> {
            if (offlineTtsRequested) return;
            offlineTtsRequested = true;
            download.setText("正在测速…");
            offlineStatus = Ui.tv(this, "正在对 GitHub 原站与各镜像站测速…", 12, R.color.inkLight, false);
            ttsCard.addView(offlineStatus);
            MirrorDownloader.pickFastest(TTS_PACKAGE_URL, new MirrorDownloader.SpeedCallback() {
                @Override public void onProgress(String message) {
                    if (offlineStatus != null) offlineStatus.setText(message);
                }
                @Override public void onDone(String chosenMirror, long latencyMs) {
                    if (offlineStatus == null) return;
                    // 后台下载：交给系统下载器，离开界面也继续；可再点一次改用多路并行
                    long taskId = MirrorDownloader.startBackgroundDownload(OnboardingActivity.this,
                            chosenMirror, TTS_PACKAGE_URL, "ChinaStudyFree-Offline-TTS.zip");
                    if (taskId > 0) {
                        offlineStatus.setText("已转入后台下载（可在通知栏查看进度），"
                                + "下载完成后到「我的 → 设置」安装。");
                        return;
                    }
                    offlineStatus.setText("后台下载不可用，改用多路并行下载…");
                    MirrorDownloader.downloadParallel(chosenMirror, TTS_PACKAGE_URL,
                            ttsZipFile(), 64, new MirrorDownloader.DownloadCallback() {
                        @Override public void onProgress(final int percent) {
                            if (offlineStatus != null) offlineStatus.setText("并行下载中 " + percent + "%");
                        }
                        @Override public void onDone(File f) {
                            if (offlineStatus == null) return;
                            offlineStatus.setText("下载完成，正在解压…");
                            OfflineAudio.install(OnboardingActivity.this, f, ok -> {
                                if (offlineStatus == null) return;
                                offlineStatus.setText(ok ? "✓ 离线语音包已就绪，可离线朗读" : "解压失败");
                                if (ok) P.setOfflineTtsReady(true);
                            });
                        }
                        @Override public void onError(final String message) {
                            if (offlineStatus != null) offlineStatus.setText(message);
                        }
                    });
                }
            });
        });
        ttsCard.addView(download);
        body.addView(ttsCard);
        body.addView(Ui.gap(this, 12));

        // 3) 重要提示：不下载离线语音 → 在线 TTS 也需要联网
        LinearLayout warn = Ui.card(this, R.color.warning, 12);
        warn.setBackground(Ui.roundStroke(Ui.color(this, R.color.warningPale),
                Ui.color(this, R.color.warning), Ui.dp(this, 2), Ui.dp(this, 12)));
        warn.addView(Ui.tv(this, "ℹ️ 关于在线朗读", 15, R.color.ink, true));
        warn.addView(Ui.gap(this, 4));
        warn.addView(Ui.tv(this, "如果不下载离线语音包，朗读功能会走在线合成，同样需要联网。"
                + "无论是否下载，课程、解析、练习等核心功能都完全离线可用。",
                13, R.color.inkLight, false));
        body.addView(warn);
    }

    private File ttsZipFile() {
        File dir = new File(getFilesDir(), "offline");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, "offline-tts.zip");
    }

    // ================= Step 5: AI 配置 =================
    private EditText keyEdit, urlEdit;
    private String aiChoice = "kilo";

    /** 当前选择对应的默认网关地址 */
    private static String defaultBase(String provider) {
        if ("kilo".equals(provider)) return "https://api.kilo.ai/api/gateway";
        if ("opencode".equals(provider)) return "https://opencode.ai/zen/v1";
        return "";
    }

    private void renderAi(LinearLayout body) {
        body.addView(Ui.section(this, "AI 问答（可选）"));
        TextView hint = Ui.tv(this, "配置后可用 AI 出题/讲解；不配置也能正常使用全部离线课程。",
                13, R.color.inkLight, false);
        body.addView(hint);
        body.addView(Ui.gap(this, 12));

        addAiOption(body, "kilo", "Kilo Gateway · 匿名免费（推荐）",
                "无需账号和 Key，免费模型 kilo-auto/free，约 200 次/小时/IP");
        addAiOption(body, "opencode", "OpenCode Zen · 免费模型",
                "使用 opencode.ai/zen/v1 的 -free 模型（部分模型有客户端限制）");
        addAiOption(body, "custom", "自定义网关 / 自有 Key",
                "OpenAI 兼容接口，填 baseURL 与 Key");
        addAiOption(body, "none", "暂不配置", "保持 100% 离线，不影响任何学习功能");

        body.addView(Ui.gap(this, 8));
        urlEdit = new EditText(this);
        urlEdit.setHint("baseURL（自定义时填写）");
        String savedBase = P.getAiBaseUrl();
        urlEdit.setText(savedBase.isEmpty() ? defaultBase(aiChoice) : savedBase);
        urlEdit.setTextSize(15);
        body.addView(urlEdit);
        keyEdit = new EditText(this);
        keyEdit.setHint("API Key（Kilo 匿名免费可留空）");
        keyEdit.setText(P.getAiKey());
        keyEdit.setTextSize(15);
        body.addView(keyEdit);
    }

    private void addAiOption(LinearLayout body, final String id, String title, String desc) {
        LinearLayout card = Ui.card(this, R.color.card, 12);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, id.equals(aiChoice) ? R.color.primary : R.color.line),
                Ui.dp(this, 2), Ui.dp(this, 12)));
        card.addView(Ui.tv(this, (id.equals(aiChoice) ? "● " : "○ ") + title, 15, R.color.ink, true));
        card.addView(Ui.gap(this, 2));
        card.addView(Ui.tv(this, desc, 12, R.color.inkLight, false));
        card.setOnClickListener(v -> {
            aiChoice = id;
            String base = urlEdit == null ? "" : urlEdit.getText().toString().trim();
            String key = keyEdit == null ? "" : keyEdit.getText().toString().trim();
            if (base.isEmpty() || base.equals(defaultBase(aiChoice))) base = defaultBase(id);
            render();
            urlEdit.setText(base);
            keyEdit.setText(key);
        });
        body.addView(card);
    }

    private int stageIndex(String stage) {
        for (int i = 0; i < STAGES.length; i++) if (STAGES[i].equals(stage)) return i;
        return 0;
    }

    private TextView centered(String s, float sp, int colorRes, boolean bold) {
        TextView t = Ui.tv(this, s, sp, colorRes, bold);
        t.setGravity(Gravity.CENTER);
        return t;
    }
}
