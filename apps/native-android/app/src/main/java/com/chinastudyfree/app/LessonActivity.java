package com.chinastudyfree.app;

import android.app.Activity;
import android.app.Dialog;
import android.content.ComponentCallbacks2;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** 课程页：web 风逐题流程（顶部进度条+红心），7 题型判分，结束结算屏。 */
public class LessonActivity extends Activity {

    private String bookId;
    private String lessonId;
    private String lessonTitle;
    private JSONObject lesson;
    private JSONArray questions;
    private int total;

    /** 课前教学卡片的页码与内容 */
    private int introPage = 0;
    private final List<IntroPage> introPages = new ArrayList<>();

    /** 教学页：标题 + 正文 + 矢量图标类型（不使用 emoji） */
    private static final class IntroPage {
        final String title;
        final String body;
        final int icon;
        IntroPage(String title, String body, int icon) {
            this.title = title; this.body = body; this.icon = icon;
        }
    }

    private int currentIndex = 0;
    private int answeredCount = 0;
    private int correctCount = 0;
    private boolean lessonFinished = false;

    private LinearLayout bodyContainer;
    private View progressFill, progressSpacer;
    private TextView heartsText;
    private TextView progressLabel;
    /** 当前题目，用于答错时写入错题本 */
    private JSONObject currentQuestion;
    /** 红心耗尽弹窗只弹一次，避免每答错一题叠加一层 Dialog */
    private boolean noHeartsDialogShown;
    private Dialog noHeartsDialog;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        bookId = getIntent().getStringExtra("bookId");
        lessonId = getIntent().getStringExtra("lessonId");
        if (bookId == null) bookId = "g1up";
        if (lessonId == null) lessonId = "";

        loadLessonAsync();
    }

    /** 后台线程定位并解析课程：主线程解析整本教材 JSON 会造成数秒白屏 */
    private void loadLessonAsync() {
        buildShell();
        showLoading();
        new Thread(() -> {
            final JSONObject found = Data.findLesson(this, bookId, lessonId);
            final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
            h.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                lesson = found;
                if (lesson == null) {
                    Ui.error(this, "找不到这节小课：" + lessonId);
                    return;
                }
                lessonTitle = clean(Data.s(lesson, "title"));
                questions = Data.arr(lesson, "questions");
                total = questions.length();
                Progress.get(this).setActiveBookId(bookId);
                Progress.get(this).setActiveLesson(lessonId, lessonTitle);
                if (total == 0) {
                    // 空题目课程不能结算：否则白拿 3 宝石、算一节完成并推进连胜。
                    Ui.error(this, "本课暂无题目，请返回选择其它课程");
                    finish();
                    return;
                }
                // 先教学、后答题：有课前讲解时先走 Intro 卡片，翻完再进入第一题
                showKnowledgeIntro();
            });
        }, "lesson-load").start();
    }

    /** 加载中的占位提示 */
    private void showLoading() {
        if (bodyContainer == null) return;
        bodyContainer.removeAllViews();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(android.view.Gravity.CENTER);
        box.setPadding(0, Ui.dp(this, 40), 0, Ui.dp(this, 40));
        TextView t = Ui.tv(this, "正在加载课程…", 15, R.color.inkLight, false);
        t.setGravity(android.view.Gravity.CENTER);
        box.addView(t);
        bodyContainer.addView(box);
    }

    /**
     * 课前教学「先学后练」：把 lesson.knowledge 拆成若干张卡片，
     * 逐屏展示核心概念 / 规律公式 / 易错点 / 小贴士，最后一屏点「开始答题」。
     * 没有可用讲解时直接进答题，行为与旧版一致。
     */
    private void showKnowledgeIntro() {
        introPages.clear();
        JSONObject k = lesson.optJSONObject("knowledge");
        if (k == null) { renderQuestion(0); return; }

        String concept = Data.s(k, "core_concept").trim();
        String formula = Data.s(k, "key_formula").trim();
        String tips = Data.s(k, "tips").trim();
        JSONArray mistakes = Data.arr(k, "common_mistakes");

        if (!concept.isEmpty()) introPages.add(new IntroPage("这是什么？", concept, LessonIconDrawable.BOOK));
        if (!formula.isEmpty()) introPages.add(new IntroPage("记住这个", formula, LessonIconDrawable.KEY));
        for (int i = 0; i < mistakes.length(); i++) {
            String m = mistakes.optString(i, "").trim();
            if (!m.isEmpty()) introPages.add(new IntroPage("容易错", m, LessonIconDrawable.WARN));
        }
        if (!tips.isEmpty()) introPages.add(new IntroPage("小妙招", tips, LessonIconDrawable.BULB));

        if (introPages.isEmpty()) { renderQuestion(0); return; }
        introPage = 0;
        renderIntroPage();
    }

    /** 渲染当前教学卡片 */
    private void renderIntroPage() {
        bodyContainer.removeAllViews();
        IntroPage page = introPages.get(introPage);
        int totalPages = introPages.size();
        boolean last = introPage == totalPages - 1;

        progressLabel.setText("课前小课堂 · " + (introPage + 1) + " / " + totalPages);
        float frac = (float) (introPage + 1) / totalPages;
        if (progressFill != null && progressSpacer != null) {
            progressFill.setLayoutParams(new LinearLayout.LayoutParams(0, Ui.dp(this, 14), frac));
            progressSpacer.setLayoutParams(new LinearLayout.LayoutParams(0, Ui.dp(this, 14), 1f - frac));
        }

        bodyContainer.addView(Ui.tv(this, lessonTitle, 22, R.color.ink, true));
        bodyContainer.addView(Ui.gap(this, 16));

        LinearLayout card = Ui.card(this, R.color.brandPale, 20);
        TextView heading = Ui.tv(this, page.title, 19, R.color.brandDark, true);
        // 矢量图标代替 emoji：与 Web 端 icons.tsx 同样的线性风格
        int iconSize = Ui.dp(this, 22);
        LessonIconDrawable icon = new LessonIconDrawable(
                Ui.color(this, R.color.brandDark), page.icon);
        icon.setBounds(0, 0, iconSize, iconSize);
        heading.setCompoundDrawables(icon, null, null, null);
        heading.setCompoundDrawablePadding(Ui.dp(this, 10));
        card.addView(heading);
        card.addView(Ui.gap(this, 12));
        card.addView(Ui.tv(this, page.body, 16, R.color.ink, false));
        bodyContainer.addView(card);

        bodyContainer.addView(Ui.gap(this, 24));
        TextView next = Ui.button(this, last ? "开始答题 →" : "下一页 →",
                R.color.primary, R.color.primaryDark, R.color.card, 16);
        next.setOnClickListener(v -> {
            if (last) {
                progressLabel.setText("");
                renderQuestion(0);
            } else {
                introPage++;
                renderIntroPage();
            }
        });
        bodyContainer.addView(next);
        bodyContainer.addView(Ui.gap(this, 12));
        bodyContainer.addView(Ui.tv(this, "先理解，再练习 · 共 " + totalPages + " 页",
                13, R.color.inkLight, false));
    }

    private void buildShell() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Ui.color(this, R.color.card));

        // 顶部栏：返回 + 进度条 + 红心
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 12));

        TextView back = Ui.tv(this, "‹", 26, R.color.secondary, true);
        back.setPadding(0, 0, Ui.dp(this, 10), 0);
        back.setClickable(true); back.setFocusable(true);
        back.setOnClickListener(v -> finish());
        top.addView(back);

        LinearLayout track = new LinearLayout(this);
        track.setOrientation(LinearLayout.HORIZONTAL);
        int h = Ui.dp(this, 14);
        track.setLayoutParams(Ui.lpWeight(1f));
        ((LinearLayout.LayoutParams) track.getLayoutParams()).height = h;
        track.setBackground(Ui.round(Ui.color(this, R.color.swan), Ui.dp(this, 7)));
        progressFill = new View(this);
        progressFill.setBackgroundColor(Ui.color(this, R.color.primary));
        progressFill.setLayoutParams(new LinearLayout.LayoutParams(0, h, 0f));
        progressSpacer = new View(this);
        progressSpacer.setLayoutParams(new LinearLayout.LayoutParams(0, h, 1f));
        track.addView(progressFill); track.addView(progressSpacer);
        top.addView(track);

        top.addView(Ui.hgap(this, 10));
        heartsText = Ui.tv(this, "❤ " + Progress.get(this).getHearts(), 15, R.color.cardinal, true);
        top.addView(heartsText);
        root.addView(top);

        progressLabel = Ui.tv(this, "", 13, R.color.inkLight, false);
        progressLabel.setPadding(Ui.dp(this, 14), 0, Ui.dp(this, 14), Ui.dp(this, 8));
        root.addView(progressLabel);

        ScrollView sv = new ScrollView(this);
        sv.setVerticalScrollBarEnabled(false);
        bodyContainer = new LinearLayout(this);
        bodyContainer.setOrientation(LinearLayout.VERTICAL);
        bodyContainer.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), Ui.dp(this, 40));
        sv.addView(bodyContainer, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(sv, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
    }

    private void renderQuestion(int idx) {
        bodyContainer.removeAllViews();
        currentIndex = idx;
        JSONObject q = questions.optJSONObject(idx);
        if (q == null) { finishLesson(); return; }
        currentQuestion = q;
        final String type = Data.s(q, "type");
        final String ans = Data.s(q, "ans");
        final String exp = Data.s(q, "exp");

        // 进度（fill 与 spacer 权重之和恒为 1，否则进度条永远填不满）
        float frac = total > 0 ? (float) idx / total : 0f;
        setProgress(frac);
        progressLabel.setText("第 " + (idx + 1) + " / " + total + " 题 · " + typeLabel(type));

        LinearLayout card = Ui.card(this, R.color.card, 0);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 16)));
        card.addView(Ui.tv(this, typeLabel(type) + " · " + Data.i(q, "score") + " 分", 13, R.color.inkLight, true));
        card.addView(Ui.gap(this, 8));
        card.addView(Ui.tv(this, Data.s(q, "q"), 17, R.color.ink, false));
        card.addView(Ui.gap(this, 12));
        bodyContainer.addView(card);

        // 知识点标签：课前教学已单独展示详细讲解，这里只保留一个轻量标签
        JSONObject knowledge = lesson.optJSONObject("knowledge");
        if (knowledge != null) {
            String point = Data.s(knowledge, "point").trim();
            if (!point.isEmpty()) {
                LinearLayout kc = Ui.card(this, R.color.brandPale, 12);
                TextView label = Ui.tv(this, point, 13, R.color.brandDark, false);
                int iconSize = Ui.dp(this, 16);
                LessonIconDrawable pin = new LessonIconDrawable(
                        Ui.color(this, R.color.brandDark), LessonIconDrawable.BOOK);
                pin.setBounds(0, 0, iconSize, iconSize);
                label.setCompoundDrawables(pin, null, null, null);
                label.setCompoundDrawablePadding(Ui.dp(this, 6));
                kc.addView(label);
                bodyContainer.addView(kc);
            }
        }

        final LinearLayout fbSlot = new LinearLayout(this);
        fbSlot.setOrientation(LinearLayout.VERTICAL);
        bodyContainer.addView(fbSlot);

        if ("choice".equals(type) || "true_false".equals(type)) {
            List<String> labels = new ArrayList<>();
            if ("true_false".equals(type)) { labels.add("对"); labels.add("错"); }
            else { JSONArray opts = Data.arr(q, "opts");
                for (int k = 0; k < opts.length(); k++) labels.add(opts.optString(k, "")); }
            for (final String label : labels) {
                final TextView opt = Ui.option(this, label);
                opt.setOnClickListener(v -> {
                    if (answeredCount > idx) return;
                    boolean ok = norm(label).equals(norm(ans));
                    gradeChoice(card, labels, ans, opt, ok, exp, fbSlot);
                });
                card.addView(opt);
            }
        } else if ("calculation".equals(type) || "fill_blank".equals(type) || "fill_blank_text".equals(type)) {
            final EditText et = new EditText(this);
            et.setHint("请输入答案");
            et.setTextSize(16);
            et.setSingleLine(true);
            et.setInputType(InputType.TYPE_CLASS_TEXT);
            et.setImeOptions(EditorInfo.IME_ACTION_DONE);
            et.setPadding(Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 12));
            et.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                    Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 12)));
            LinearLayout.LayoutParams elp = Ui.lpMatch();
            elp.setMargins(0, 0, 0, Ui.dp(this, 10));
            card.addView(et, elp);

            TextView submit = Ui.button(this, "检查", R.color.secondary, R.color.secondaryDark, R.color.card, 16);
            card.addView(submit);
            View.OnClickListener doSubmit = v -> {
                if (answeredCount > idx) return;
                String user = et.getText().toString();
                if (user.trim().length() == 0) { Ui.toast(this, "先写个答案吧"); return; }
                boolean ok = norm(user).equals(norm(ans));
                et.setEnabled(false);
                submit.setClickable(false); submit.setAlpha(0.5f);
                gradeInput(ok, ans, exp, fbSlot);
            };
            submit.setOnClickListener(doSubmit);
            et.setOnEditorActionListener((v, action, ev) -> {
                if (action == EditorInfo.IME_ACTION_DONE) { doSubmit.onClick(v); return true; }
                return false;
            });
        } else {
            // matching / word_order：自测 + 参考答案
            JSONArray opts = Data.arr(q, "opts");
            for (int k = 0; k < opts.length(); k++) {
                TextView t = Ui.option(this, (k + 1) + ". " + opts.optString(k, ""));
                t.setClickable(false); t.setFocusable(false);
                Ui.paintMuted(this, t);
                card.addView(t);
            }
            TextView reveal = Ui.button(this, "查看参考答案", R.color.secondary, R.color.secondaryDark, R.color.card, 15);
            card.addView(reveal);
            reveal.setOnClickListener(v -> {
                if (answeredCount > idx) return;
                // 与 Lite 端 settle(q, false, ...) 一致：自测题推进进度但绝不记为答对。
                // 若 correctCount++，不看题也能拿满分/三星与宝石，学习记录失真。
                answeredCount++;
                fbSlot.removeAllViews();
                fbSlot.addView(Ui.feedback(this,
                        "参考答案：" + ans + (exp.length() > 0 ? "\n\n解析：" + exp : ""), true));
                addAiExplainButton(fbSlot);
                reveal.setVisibility(View.GONE);
                addContinue();
            });
        }
    }

    /** 在反馈区追加「AI 讲解本题」按钮（仅配置了 AI 时可用） */
    private void addAiExplainButton(LinearLayout fbSlot) {
        if (currentQuestion == null) return;
        TextView aiBtn = Ui.ghostButton(this, "✨ AI 讲解本题", R.color.secondary);
        aiBtn.setOnClickListener(v -> {
            aiBtn.setText("AI 讲解中…");
            aiBtn.setClickable(false);
            final String q = Data.s(currentQuestion, "q");
            final String a = Data.s(currentQuestion, "ans");
            final String e = Data.s(currentQuestion, "exp");
            AiClient.explain(this, q, a, e, new AiClient.Callback() {
                @Override public void onResult(String text) {
                    fbSlot.addView(Ui.feedback(LessonActivity.this, "AI 讲解：" + text, true));
                }
                @Override public void onError(String message) {
                    Ui.toast(LessonActivity.this, message);
                    aiBtn.setText("✨ AI 讲解本题");
                    aiBtn.setClickable(true);
                }
            });
        });
        fbSlot.addView(aiBtn);
    }

    private void setProgress(float frac) {
        float f = Math.max(0f, Math.min(1f, frac));
        if (progressFill != null) {
            ((LinearLayout.LayoutParams) progressFill.getLayoutParams()).weight = f;
            progressFill.requestLayout();
        }
        if (progressSpacer != null) {
            ((LinearLayout.LayoutParams) progressSpacer.getLayoutParams()).weight = 1f - f;
            progressSpacer.requestLayout();
        }
    }

    private void gradeChoice(LinearLayout card, List<String> labels, String ans,
                             TextView chosen, boolean ok, String exp, LinearLayout fbSlot) {
        if (answeredCount > currentIndex) return;
        answeredCount++;
        if (ok) correctCount++; else { loseHeart(); recordMistake(); }
        for (int i = 0; i < card.getChildCount(); i++) {
            View v = card.getChildAt(i);
            if (v instanceof TextView && labels.contains(((TextView) v).getText().toString())) {
                TextView tv = (TextView) v;
                tv.setClickable(false);
                if (norm(tv.getText().toString()).equals(norm(ans))) Ui.paintCorrect(this, tv);
                else Ui.paintMuted(this, tv);
            }
        }
        if (!ok) Ui.paintWrong(this, chosen);
        fbSlot.removeAllViews();
        fbSlot.addView(Ui.feedback(this,
                (ok ? "✓ 答对了！" : "✗ 正确答案：" + ans) + (exp.length() > 0 ? "\n\n解析：" + exp : ""), ok));
        addAiExplainButton(fbSlot);
        addContinue();
    }

    private void gradeInput(boolean ok, String ans, String exp, LinearLayout fbSlot) {
        if (answeredCount > currentIndex) return;
        answeredCount++;
        if (ok) correctCount++; else { loseHeart(); recordMistake(); }
        fbSlot.removeAllViews();
        fbSlot.addView(Ui.feedback(this,
                (ok ? "✓ 答对了！" : "✗ 正确答案：" + ans) + (exp.length() > 0 ? "\n\n解析：" + exp : ""), ok));
        addAiExplainButton(fbSlot);
        addContinue();
    }

    private void addContinue() {
        TextView cont = Ui.button(this,
                currentIndex + 1 >= total ? "完成本课 →" : "继续 ›",
                R.color.primary, R.color.primaryDark, R.color.card, 16);
        cont.setOnClickListener(v -> {
            if (currentIndex + 1 >= total) finishLesson();
            else renderQuestion(currentIndex + 1);
        });
        bodyContainer.addView(cont);
    }

    /** 答错写入错题本（SRS 复习的数据来源）。题目 id 在单课内唯一。 */
    private void recordMistake() {
        if (currentQuestion == null) return;
        Progress.get(this).addMistake(lessonId, lessonTitle, currentQuestion);
    }

    private void loseHeart() {
        Progress P = Progress.get(this);
        P.loseHeart();
        if (heartsText != null) heartsText.setText("❤ " + P.getHearts());
        // 只弹一次；否则红心已为 0 后每答错一题都会叠加一层 Dialog
        if (P.getHearts() <= 0 && !noHeartsDialogShown) {
            noHeartsDialogShown = true;
            showNoHearts();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (lesson == null) return; // 走了 Ui.error 兜底页
        Progress P = Progress.get(this);
        P.refreshHearts();
        if (heartsText != null) heartsText.setText("❤ " + P.getHearts());
        // 弹窗被 onPause 关掉（按 Home / 切走）但红心仍为 0 时重新拦截，
        // 否则可无限答题且不扣红心、白拿经验与宝石。
        if (!lessonFinished && P.getHearts() <= 0
                && (noHeartsDialog == null || !noHeartsDialog.isShowing())) {
            noHeartsDialogShown = true;
            showNoHearts();
        }
    }

    @Override
    protected void onPause() {
        if (noHeartsDialog != null && noHeartsDialog.isShowing()) noHeartsDialog.dismiss();
        noHeartsDialog = null;
        noHeartsDialogShown = false; // 允许 onResume 在红心仍为 0 时重新弹
        Progress.get(this).flush(); // 强制落盘合并的进度
        super.onPause();
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        // 内存吃紧时释放教材 JSON 缓存（可随时重新解析）
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
            Data.trimCaches();
        }
    }

    private void showNoHearts() {
        if (isFinishing() || isDestroyed()) { finish(); return; }
        final Dialog d = new Dialog(this);
        noHeartsDialog = d;
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        // 红心已耗尽：不允许按返回键关掉后继续无成本答题，只能补满或结束本课
        d.setCancelable(false);
        LinearLayout dim = new LinearLayout(this);
        dim.setBackgroundColor(Color.argb(140, 0, 0, 0));
        dim.setGravity(Gravity.CENTER);
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackgroundColor(Ui.color(this, R.color.card));
        card.setPadding(Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22), Ui.dp(this, 22));
        card.setBackground(Ui.round(Ui.color(this, R.color.card), Ui.dp(this, 18)));
        card.addView(centered("💔 红心用完啦", 20, R.color.cardinal, true));
        card.addView(Ui.gap(this, 8));
        card.addView(centered("休息一下，红心会慢慢恢复（每 5 分钟 1 颗）", 14, R.color.inkLight, false));
        card.addView(Ui.gap(this, 16));
        Progress P = Progress.get(this);
        TextView refill = Ui.button(this, "花 350 💎 补满", R.color.cardinal, R.color.dangerDark, R.color.card, 15);
        refill.setOnClickListener(v -> {
            if (P.buyHeartRefill()) { if (heartsText != null) heartsText.setText("❤ " + P.getHearts());
                Ui.toast(this, "红心已补满"); d.dismiss(); noHeartsDialogShown = false; }
            else Ui.toast(this, "宝石不足");
        });
        card.addView(refill);
        card.addView(Ui.gap(this, 8));
        TextView later = Ui.ghostButton(this, "结束本课", R.color.wolf);
        later.setOnClickListener(v -> { d.dismiss(); finish(); });
        card.addView(later);
        dim.addView(card);
        d.setContentView(dim);
        if (d.getWindow() != null) {
            d.getWindow().setBackgroundDrawable(new GradientDrawable());
            d.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        }
        d.show();
    }

    private void finishLesson() {
        if (lessonFinished) return;
        lessonFinished = true;
        Progress P = Progress.get(this);
        int before = P.getCompletedLessonCount();
        Progress.LessonOutcome o = P.completeLesson(lessonId, lessonTitle, correctCount, total, false);
        List<String> newly = P.checkAndUnlockAchievements();

        // 继续学习指向下一课
        List<JSONObject> all = Data.flatLessons(this, bookId);
        int cur = -1;
        for (int k = 0; k < all.size(); k++) if (lessonId.equals(Data.s(all.get(k), "id"))) { cur = k; break; }
        if (cur >= 0 && cur + 1 < all.size()) {
            P.setActiveLesson(Data.s(all.get(cur + 1), "id"), clean(Data.s(all.get(cur + 1), "title")));
        }

        showComplete(o, newly, cur, all);

        // 自动云同步：完成一节课时进度已变动，后台上传（离线/失败静默降级）
        android.content.SharedPreferences cloud =
                getSharedPreferences("csf_cloud", android.content.Context.MODE_PRIVATE);
        if (cloud.getBoolean("auto_sync", false) && CloudSync.hasIdentity(this)) {
            P.flush();
            CloudSync.autoUpload(this, new CloudSync.Callback() {
                @Override public void onSuccess(org.json.JSONObject data) {}
                @Override public void onError(String message) {}
            });
        }
    }

    private void showComplete(Progress.LessonOutcome o, List<String> newly, int cur, List<JSONObject> all) {
        bodyContainer.removeAllViews();
        setProgress(1f);
        progressLabel.setText("本课完成！");

        LinearLayout card = Ui.card(this, R.color.card, 0);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 16)));
        card.addView(centered("🎉 太棒了！", 24, R.color.primary, true));
        card.addView(Ui.gap(this, 10));
        card.addView(Ui.stars(this, o.stars, 3));
        card.addView(Ui.gap(this, 14));
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        row.addView(statBox("⭐ " + o.xpGained, "经验"));
        row.addView(Ui.hgap(this, 14));
        row.addView(statBox("💎 +" + o.gemsGained, "宝石"));
        row.addView(Ui.hgap(this, 14));
        row.addView(statBox("🔥 " + o.streakAfter, "连胜"));
        card.addView(row);
        if (o.dailyGoalReachedNow) {
            card.addView(Ui.gap(this, 10));
            card.addView(centered("🏁 达成今日目标！", 15, R.color.warning, true));
        }
        bodyContainer.addView(card);

        if (!newly.isEmpty()) {
            LinearLayout ach = Ui.card(this, R.color.warning, 12);
            ach.setBackground(Ui.roundStroke(Ui.color(this, R.color.purplePale),
                    Ui.color(this, R.color.beetle), Ui.dp(this, 2), Ui.dp(this, 12)));
            ach.addView(Ui.tv(this, "🏅 解锁成就：", 14, R.color.ink, true));
            for (String n : newly) ach.addView(Ui.tv(this, "  · " + n, 14, R.color.ink, false));
            bodyContainer.addView(ach);
        }

        // 按钮
        LinearLayout btns = new LinearLayout(this);
        btns.setOrientation(LinearLayout.HORIZONTAL);
        boolean hasNext = (cur >= 0 && cur + 1 < all.size());
        btns.setWeightSum(hasNext ? 2f : 1f);
        if (hasNext) {
            TextView next = Ui.button(this, "下一课 ›", R.color.primary, R.color.primaryDark, R.color.card, 16);
            next.setLayoutParams(Ui.lpWeight(1f));
            final String nid = Data.s(all.get(cur + 1), "id");
            next.setOnClickListener(v -> {
                android.content.Intent in = new android.content.Intent(this, LessonActivity.class);
                in.putExtra("bookId", bookId); in.putExtra("lessonId", nid);
                startActivity(in); finish();
            });
            btns.addView(next);
            btns.addView(Ui.hgap(this, 8));
        }
        TextView back = Ui.ghostButton(this, "返回教材", R.color.wolf);
        back.setLayoutParams(Ui.lpWeight(1f));
        back.setOnClickListener(v -> {
            android.content.Intent in = new android.content.Intent(this, BookActivity.class);
            in.putExtra("bookId", bookId);
            startActivity(in); finish();
        });
        btns.addView(back);
        bodyContainer.addView(btns);
    }

    private LinearLayout statBox(String big, String small) {
        LinearLayout b = new LinearLayout(this);
        b.setOrientation(LinearLayout.VERTICAL);
        b.setGravity(Gravity.CENTER);
        b.addView(Ui.tv(this, big, 20, R.color.ink, true));
        b.addView(Ui.tv(this, small, 12, R.color.inkLight, false));
        return b;
    }

    private TextView centered(String s, float sp, int colorRes, boolean bold) {
        TextView t = Ui.tv(this, s, sp, colorRes, bold);
        t.setGravity(Gravity.CENTER);
        return t;
    }

    private static String clean(String s) {
        if (s == null) return "";
        return s.contains("[object Object]") ? "本节课" : s;
    }

    private static String norm(String s) {
        if (s == null) return "";
        return s.trim()
                .replaceAll("\\s+", "")
                .replace("，", ",").replace("、", ",").replace("。", "")
                .replace("：", ":").replace("；", ";")
                .replace("（", "(").replace("）", ")")
                .replace("(", "").replace(")", "")
                .replace("／", "/")
                .toLowerCase(Locale.ROOT);
    }

    private static String typeLabel(String type) {
        switch (type) {
            case "choice": return "选择题";
            case "true_false": return "判断题";
            case "calculation": return "计算题";
            case "fill_blank": return "填空题";
            case "fill_blank_text": return "填空题";
            case "matching": return "连线题（自测）";
            case "word_order": return "排序题（自测）";
            default: return "练习题";
        }
    }
}
