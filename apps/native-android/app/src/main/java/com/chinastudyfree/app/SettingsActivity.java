package com.chinastudyfree.app;

import android.content.Context;
import android.content.Intent;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.File;

/** 设置页：静音 / 自动朗读 / 每日目标 / 重置进度。 */
public class SettingsActivity extends BaseActivity {

    @Override
    protected boolean useBack() { return true; }
    @Override
    protected boolean useBottomNav() { return false; }

    @Override
    protected String titleText() { return "设置"; }

    @Override
    protected void buildContent(LinearLayout c) {
        c.addView(toggleRow("🔊 静音", "关闭所有音效", P.isMuted(), v -> {
            P.setMuted(!P.isMuted()); rebuild();
        }));
        c.addView(toggleRow("🗣️ 自动朗读", "进入题目自动朗读题干", P.isAutoNarrate(), v -> {
            P.setAutoNarrate(!P.isAutoNarrate()); rebuild();
        }));

        // 每日目标
        LinearLayout goalCard = Ui.rowCard(this, R.color.card, 14);
        goalCard.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));
        TextView gt = Ui.tv(this, "🎯 每日目标", 16, R.color.ink, true);
        gt.setLayoutParams(Ui.lpWeight(1f));
        goalCard.addView(gt);
        final TextView gv = Ui.tv(this, P.getDailyGoal() + " XP", 15, R.color.primary, true);
        goalCard.addView(gv);
        goalCard.setClickable(true); goalCard.setFocusable(true);
        goalCard.setOnClickListener(v -> {
            int[] opts = Progress.DAILY_GOAL_OPTIONS;
            int cur = P.getDailyGoal(); int idx = 0;
            for (int i = 0; i < opts.length; i++) if (opts[i] == cur) idx = i;
            P.setDailyGoal(opts[(idx + 1) % opts.length]);
            rebuild();
        });
        c.addView(goalCard);

        c.addView(Ui.gap(this, 14));
        TextView onboarding = Ui.button(this, "重新查看引导（学段 / 教材版本 / AI 配置）",
                R.color.secondary, R.color.secondaryDark, R.color.card, 15);
        onboarding.setOnClickListener(v -> {
            if (isFinishing() || isDestroyed()) return;
            startActivity(new Intent(this, OnboardingActivity.class));
        });
        c.addView(onboarding);

        // 云端同步（与 Web/桌面/iOS 对齐）
        c.addView(Ui.gap(this, 14));
        TextView cloud = Ui.button(this, "☁️ 云端同步（换设备接着学）",
                R.color.secondary, R.color.secondaryDark, R.color.card, 15);
        cloud.setOnClickListener(v -> {
            if (isFinishing() || isDestroyed()) return;
            startActivity(new Intent(this, CloudSyncActivity.class));
        });
        c.addView(cloud);

        // 检查更新
        c.addView(Ui.gap(this, 14));
        c.addView(updateCard());

        // 离线语音包管理
        c.addView(Ui.gap(this, 14));
        c.addView(offlineAudioCard());

        // 存储与缓存
        c.addView(Ui.gap(this, 14));
        c.addView(storageCard());

        c.addView(Ui.gap(this, 10));
        TextView reset = Ui.button(this, "重置全部进度", R.color.cardinal, R.color.dangerDark, R.color.card, 15);
        reset.setOnClickListener(v -> confirmReset());
        c.addView(reset);

        c.addView(Ui.gap(this, 10));
        c.addView(Ui.tv(this, "聪聪学堂 · 数据仅存于本机 · 题目解析已内置", 12, R.color.inkLight, false));
    }

    /** 检查更新：查 GitHub 最新 Release，有新版则原站/镜像测速后后台下载 APK */
    private LinearLayout updateCard() {
        LinearLayout card = Ui.card(this, R.color.card, 14);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));
        card.addView(Ui.tv(this, "⬆️ 检查更新", 16, R.color.ink, true));
        final TextView status = Ui.tv(this,
                "当前版本 " + UpdateManager.currentVersion(this) + " · 仅在主动点击时联网",
                12, R.color.inkLight, false);
        card.addView(status);
        card.addView(Ui.gap(this, 10));

        TextView check = Ui.button(this, "检查最新版本",
                R.color.primary, R.color.primaryDark, R.color.card, 15);
        check.setOnClickListener(v -> {
            status.setText("正在查询 GitHub 最新 Release…");
            UpdateManager.check(this, new UpdateManager.Callback() {
                @Override public void onResult(UpdateManager.Info info, boolean hasUpdate, String current) {
                    if (isFinishing() || isDestroyed()) return;
                    // onResume 会重建整棵 View，旧 card 已 detach。写进去用户看不到，
                    // 反复检查还会在旧 card 上堆叠按钮。
                    if (!card.isAttachedToWindow()) return;
                    while (card.getChildCount() > 4) card.removeViewAt(card.getChildCount() - 1);
                    if (!hasUpdate) {
                        status.setText("已是最新版本 " + current + "（最新 " + info.version + "）");
                        return;
                    }
                    status.setText("发现新版本 " + info.version + "（当前 " + current + "）\n"
                            + (info.notes.isEmpty() ? "点击下载安装" : info.notes));
                    card.addView(Ui.gap(SettingsActivity.this, 8));
                    TextView dl = Ui.button(SettingsActivity.this, "下载并安装新版",
                            R.color.secondary, R.color.secondaryDark, R.color.card, 15);
                    dl.setOnClickListener(d -> {
                        status.setText("正在对原站与镜像测速…");
                        UpdateManager.download(SettingsActivity.this, info,
                                new MirrorDownloader.SpeedCallback() {
                                    @Override public void onProgress(String m) { status.setText(m); }
                                    @Override public void onDone(String mirror, long ms) { }
                                });
                    });
                    card.addView(dl);
                    TextView manual = Ui.ghostButton(SettingsActivity.this, "打开 Releases 页面", R.color.wolf);
                    manual.setOnClickListener(m -> UpdateManager.openReleases(SettingsActivity.this));
                    card.addView(manual);
                }
                @Override public void onError(String message) {
                    if (isFinishing() || isDestroyed()) return;
                    if (!card.isAttachedToWindow()) return;
                    while (card.getChildCount() > 4) card.removeViewAt(card.getChildCount() - 1);
                    // 网络失败不影响离线使用，给出手动入口
                    status.setText(message + "\n可联网后重试，或手动打开 Releases 页面");
                    TextView manual = Ui.ghostButton(SettingsActivity.this, "打开 Releases 页面", R.color.wolf);
                    manual.setOnClickListener(m -> UpdateManager.openReleases(SettingsActivity.this));
                    card.addView(manual);
                }
            });
        });
        card.addView(check);
        return card;
    }

    /** 离线语音包：状态 + 后台下载 + 多路并行下载 + 安装 */
    private LinearLayout offlineAudioCard() {
        LinearLayout card = Ui.card(this, R.color.card, 14);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));
        boolean ready = OfflineAudio.isReady(this);
        card.addView(Ui.tv(this, "🔊 离线语音包", 16, R.color.ink, true));
        card.addView(Ui.gap(this, 4));
        final TextView status = Ui.tv(this,
                ready ? "✓ 已安装，可完全离线朗读" : "未安装：未安装时朗读走在线合成，同样需要联网。",
                12, R.color.inkLight, false);
        card.addView(status);
        card.addView(Ui.gap(this, 10));

        final TextView bg = Ui.button(this, "后台下载（可切后台）",
                R.color.primary, R.color.primaryDark, R.color.card, 15);
        bg.setOnClickListener(v -> {
            final String url = MirrorDownloader.TTS_URL;
            status.setText("正在对 GitHub 原站与镜像站测速…");
            MirrorDownloader.pickFastest(url, new MirrorDownloader.SpeedCallback() {
                @Override public void onProgress(String m) { status.setText(m); }
                @Override public void onDone(String mirror, long ms) {
                    long id = MirrorDownloader.startBackgroundDownload(SettingsActivity.this, mirror, url,
                            "ChinaStudyFree-Offline-TTS.zip");
                    status.setText(id > 0 ? "已转入后台下载，可在通知栏查看进度" : "后台下载不可用，请用下方并行下载");
                }
            });
        });
        card.addView(bg);
        card.addView(Ui.gap(this, 8));

        final TextView par = Ui.button(this, "多路并行下载（最高 256 路）",
                R.color.secondary, R.color.secondaryDark, R.color.card, 15);
        par.setOnClickListener(v -> {
            final String url = MirrorDownloader.TTS_URL;
            final int lanes = parallelLanes;
            status.setText("测速中…");
            MirrorDownloader.pickFastest(url, new MirrorDownloader.SpeedCallback() {
                @Override public void onProgress(String m) { status.setText(m); }
                @Override public void onDone(String mirror, long ms) {
                    File f = new File(new File(getFilesDir(), "offline"), "offline-tts.zip");
                    MirrorDownloader.downloadParallel(mirror, url, f, lanes, new MirrorDownloader.DownloadCallback() {
                        @Override public void onProgress(final int p) { status.setText("并行下载中 " + p + "%"); }
                        @Override public void onDone(final File file) {
                            status.setText("下载完成，安装中…");
                            OfflineAudio.install(SettingsActivity.this, file, ok -> {
                                status.setText(ok ? "✓ 离线语音包已安装" : "安装失败");
                                if (ok) { P.setOfflineTtsReady(true); rebuild(); }
                            });
                        }
                        @Override public void onError(final String m) { status.setText(m); }
                    });
                }
            });
        });
        card.addView(par);
        card.addView(Ui.gap(this, 8));

        // 并行路数选择
        final TextView lanesBtn = Ui.ghostButton(this, "并行路数：" + parallelLanes + " 路", R.color.wolf);
        lanesBtn.setOnClickListener(v -> {
            parallelLanes = parallelLanes >= 256 ? 8 : parallelLanes * 2;
            lanesBtn.setText("并行路数：" + parallelLanes + " 路");
        });
        card.addView(lanesBtn);
        return card;
    }

    private int parallelLanes = 32;

    // ───────────────────────── 存储与缓存 ─────────────────────────

    /**
     * 「存储与缓存」卡片：
     *  - 后台线程统计各类占用（目录遍历是 IO，主线程做会卡）
     *  - 每类可单独清理，另提供「一键清理」
     *  - 学习进度数据明确标为不可清理，避免误操作
     */
    private LinearLayout storageCard() {
        LinearLayout card = Ui.card(this, R.color.card, 14);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));

        card.addView(Ui.tv(this, "🧹 存储与缓存", 16, R.color.ink, true));
        card.addView(Ui.gap(this, 4));

        final TextView summary = Ui.tv(this, "正在统计占用…", 13, R.color.inkLight, false);
        card.addView(summary);
        card.addView(Ui.gap(this, 10));

        // 分类明细容器（后台统计完成后填充）
        final LinearLayout detail = new LinearLayout(this);
        detail.setOrientation(LinearLayout.VERTICAL);
        card.addView(detail);

        // 一键清理
        final TextView clearAll = Ui.button(this, "一键清理全部缓存", R.color.cardinal, R.color.dangerDark, R.color.card, 15);
        clearAll.setOnClickListener(v -> confirmClearAll(summary, clearAll));
        card.addView(Ui.gap(this, 10));
        card.addView(clearAll);

        card.addView(Ui.gap(this, 8));
        card.addView(Ui.tv(this, "提示：清理缓存不会影响学习进度、宝石、连胜和错题本。",
                12, R.color.inkLight, false));

        // 后台统计
        final Context app = getApplicationContext();
        new Thread(() -> {
            final StorageManager.Entry[] entries = StorageManager.survey(app);
            final long clearable;
            long sum = 0;
            for (StorageManager.Entry e : entries) if (e.clearable) sum += e.bytes;
            clearable = sum;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                detail.removeAllViews();
                for (StorageManager.Entry e : entries) detail.addView(storageRow(e, summary, clearAll));
                summary.setText("可清理缓存共 " + StorageManager.humanSize(clearable)
                        + (clearable > 0 ? "" : "（当前没有可清理的缓存）"));
            });
        }, "storage-survey").start();

        return card;
    }

    /** 单个占用条目行：名称 + 体积 + 清理按钮 */
    private LinearLayout storageRow(final StorageManager.Entry e,
                                    final TextView summary, final TextView clearAll) {
        LinearLayout row = Ui.rowCard(this, R.color.card, 10);
        row.setBackground(Ui.roundStroke(Ui.color(this, R.color.swan),
                Ui.color(this, R.color.line), Ui.dp(this, 1), Ui.dp(this, 10)));

        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setLayoutParams(Ui.lpWeight(1f));
        left.addView(Ui.tv(this, e.label + " · " + StorageManager.humanSize(e.bytes),
                14, R.color.ink, true));
        left.addView(Ui.tv(this, e.note, 12, R.color.inkLight, false));
        row.addView(left);

        if (!e.clearable) {
            TextView keep = Ui.tv(this, "保留", 13, R.color.wolf, true);
            keep.setGravity(Gravity.CENTER);
            keep.setMinWidth(Ui.dp(this, 52));
            keep.setPadding(Ui.dp(this, 8), Ui.dp(this, 6), Ui.dp(this, 8), Ui.dp(this, 6));
            keep.setBackground(Ui.round(Ui.color(this, R.color.swan), Ui.dp(this, 10)));
            row.addView(keep);
        } else {
            final TextView del = Ui.tv(this, "清理", 13, R.color.card, true);
            del.setGravity(Gravity.CENTER);
            del.setMinWidth(Ui.dp(this, 52));
            del.setPadding(Ui.dp(this, 8), Ui.dp(this, 6), Ui.dp(this, 8), Ui.dp(this, 6));
            del.setBackground(Ui.round(Ui.color(this, R.color.cardinal), Ui.dp(this, 10)));
            del.setOnClickListener(v -> {
                if (isFinishing() || isDestroyed()) return;
                del.setEnabled(false);
                del.setAlpha(0.5f);
                final Context app = getApplicationContext();
                new Thread(() -> {
                    final long freed = StorageManager.clear(app, e.key);
                    runOnUiThread(() -> {
                        if (isFinishing() || isDestroyed()) return;
                        Ui.toast(SettingsActivity.this, freed > 0
                                ? "已释放 " + StorageManager.humanSize(freed)
                                : "没有可清理的内容");
                        rebuild();
                    });
                }, "storage-clear").start();
            });
            row.addView(del);
        }
        return row;
    }

    /** 一键清理确认弹窗 */
    private void confirmClearAll(final TextView summary, final TextView clearAll) {
        if (isFinishing() || isDestroyed()) return;
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22));
        card.setBackground(Ui.round(Ui.color(this, R.color.card), Ui.dp(this, 18)));
        card.addView(centered("清理全部缓存？", 20, R.color.ink, true));
        card.addView(Ui.gap(this, 8));
        card.addView(centered("将删除：离线语音包、下载临时文件、AI 问答缓存与日志。\n"
                + "学习进度、宝石、连胜、错题本不受影响。", 14, R.color.inkLight, false));
        card.addView(Ui.gap(this, 16));
        TextView yes = Ui.button(this, "清理", R.color.cardinal, R.color.dangerDark, R.color.card, 15);
        yes.setOnClickListener(v -> {
            dismissCurrent();
            clearAll.setEnabled(false);
            clearAll.setAlpha(0.5f);
            final Context app = getApplicationContext();
            new Thread(() -> {
                final long freed = StorageManager.clearAll(app);
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed()) return;
                    Ui.toast(SettingsActivity.this, freed > 0
                            ? "已释放 " + StorageManager.humanSize(freed)
                            : "没有可清理的缓存");
                    rebuild();
                });
            }, "storage-clear-all").start();
        });
        card.addView(yes);
        card.addView(Ui.gap(this, 8));
        TextView no = Ui.ghostButton(this, "取消", R.color.wolf);
        no.setOnClickListener(v -> dismissCurrent());
        card.addView(no);
        showDialog(card, true);
    }

    private LinearLayout toggleRow(String label, String desc, boolean on, View.OnClickListener flip) {
        LinearLayout card = Ui.rowCard(this, R.color.card, 14);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));
        LinearLayout left = new LinearLayout(this);
        left.setOrientation(LinearLayout.VERTICAL);
        left.setLayoutParams(Ui.lpWeight(1f));
        left.addView(Ui.tv(this, label, 16, R.color.ink, true));
        left.addView(Ui.tv(this, desc, 13, R.color.inkLight, false));
        card.addView(left);

        TextView pill = Ui.tv(this, on ? "开" : "关", 15, on ? R.color.card : R.color.hare, true);
        pill.setGravity(Gravity.CENTER);
        pill.setMinWidth(Ui.dp(this, 56));
        pill.setPadding(Ui.dp(this, 10), Ui.dp(this, 8), Ui.dp(this, 10), Ui.dp(this, 8));
        pill.setBackground(Ui.round(on ? Ui.color(this, R.color.primary) : Ui.color(this, R.color.swan),
                Ui.dp(this, 12)));
        card.addView(pill);
        card.setClickable(true); card.setFocusable(true);
        card.setOnClickListener(flip);
        return card;
    }

    private void confirmReset() {
        if (isFinishing() || isDestroyed()) return;
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackgroundColor(Ui.color(this, R.color.card));
        card.setPadding(Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22));
        card.setBackground(Ui.round(Ui.color(this, R.color.card), Ui.dp(this, 18)));
        card.addView(centered("确定重置？", 20, R.color.cardinal, true));
        card.addView(Ui.gap(this, 8));
        card.addView(centered("所有学习进度、宝石、连胜将清空，且无法恢复。", 14, R.color.inkLight, false));
        card.addView(Ui.gap(this, 16));
        TextView yes = Ui.button(this, "重置", R.color.cardinal, R.color.dangerDark, R.color.card, 15);
        yes.setOnClickListener(v -> {
            P.resetAll();
            Ui.toast(this, "已重置");
            dismissCurrent();
            rebuild();
        });
        card.addView(yes);
        card.addView(Ui.gap(this, 8));
        TextView no = Ui.ghostButton(this, "取消", R.color.wolf);
        no.setOnClickListener(v -> dismissCurrent());
        card.addView(no);
        showDialog(card, true); // 走统一弹窗，受 onPause 保护，避免窗口泄漏
    }

    private TextView centered(String s, float sp, int colorRes, boolean bold) {
        TextView t = Ui.tv(this, s, sp, colorRes, bold);
        t.setGravity(Gravity.CENTER);
        return t;
    }
}
