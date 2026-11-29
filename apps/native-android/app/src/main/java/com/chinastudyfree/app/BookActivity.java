package com.chinastudyfree.app;

import android.content.Intent;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** 教材页：web 风「学习路径」——单元节点 + 课程气泡（含星级/锁），顺序解锁。 */
public class BookActivity extends BaseActivity {

    private String bookId;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        bookId = getIntent().getStringExtra("bookId");
        if (bookId == null) bookId = "g1up";
        startLoad();
    }

    @Override
    protected boolean useBack() { return true; }
    @Override
    protected boolean useBottomNav() { return false; }

    @Override
    protected String titleText() {
        // 数据尚未在后台解析完时不要在主线程读 index.json（会阻塞）
        if (loadedBook == null) return "教材";
        JSONObject meta = Data.findBookMeta(this, bookId);
        if (meta != null) return Data.s(meta, "fullName");
        return bookId;
    }

    /** 已展开的单元序号集合（懒加载：点单元标题才渲染该单元课程） */
    private final java.util.Set<Integer> expandedUnits = new java.util.HashSet<>();
    /** 后台解析完成的教材数据；null 表示还在加载 */
    private JSONObject loadedBook;
    private List<JSONObject> loadedFlat;
    private boolean loading = false;
    private final android.os.Handler uiHandler =
            new android.os.Handler(android.os.Looper.getMainLooper());

    /** 后台线程解析整本教材 JSON（主线程解析 125KB 会造成明显卡顿/白屏） */
    private void startLoad() {
        loading = true;
        final String id = bookId;
        new Thread(() -> {
            // 先预热 index.json（标题要用），再解析整本教材
            Data.index(BookActivity.this);
            JSONObject book = Data.book(BookActivity.this, id);
            List<JSONObject> flat = Data.flatLessons(BookActivity.this, id);
            uiHandler.post(() -> {
                if (isFinishing() || isDestroyed()) return;
                loadedBook = book;
                loadedFlat = flat;
                loading = false;
                rebuild();
            });
        }, "book-load").start();
    }

    @Override
    protected void buildContent(LinearLayout c) {
        if (loading || loadedBook == null) {
            LinearLayout loadingCard = Ui.card(this, R.color.card, 18);
            loadingCard.setGravity(android.view.Gravity.CENTER);
            loadingCard.addView(Ui.tv(this, "📖 正在加载教材…", 16, R.color.ink, true));
            loadingCard.addView(Ui.gap(this, 6));
            loadingCard.addView(Ui.tv(this, "首次打开需解析整本教材，稍候即好", 13, R.color.inkLight, false));
            c.addView(loadingCard);
            return;
        }
        JSONObject book = loadedBook;
        List<JSONObject> flat = loadedFlat;
        int total = flat.size();
        int done = 0;
        for (JSONObject L : flat) {
            if (P.isLessonDone(Data.s(L, "id"))) done++;
        }
        float frac = total > 0 ? (float) done / total : 0f;

        LinearLayout info = Ui.card(this, R.color.primary, 14);
        info.setBackground(Ui.make3D(this, R.color.primary, R.color.primaryDark, 14, 4));
        info.addView(Ui.tv(this, "学习进度 " + done + " / " + total, 16, R.color.card, true));
        info.addView(Ui.gap(this, 8));
        info.addView(Ui.progressBar(this, frac, R.color.warning));
        c.addView(info);

        JSONArray units = Data.arr(book, "units");
        // 顺序解锁：已完成的课任意重玩；只有「第一节未完成课」可点（current），
        // 其后所有未完成课一律 locked（与 web BookPathView 一致）。
        boolean[] foundCurrent = {false};
        int currentUnit = -1;
        for (int u = 0; u < units.length(); u++) {
            JSONObject unit = units.optJSONObject(u);
            if (unit == null) continue;
            JSONArray lessons = Data.arr(unit, "lessons");
            boolean unitHasCurrent = false;
            for (int k = 0; k < lessons.length(); k++) {
                JSONObject L = lessons.optJSONObject(k);
                if (L == null) continue;
                if (!P.isLessonDone(Data.s(L, "id")) && !foundCurrent[0]) { unitHasCurrent = true; foundCurrent[0] = true; }
            }
            if (unitHasCurrent && currentUnit < 0) currentUnit = u;
        }
        if (currentUnit >= 0) expandedUnits.add(currentUnit);

        for (int u = 0; u < units.length(); u++) {
            JSONObject unit = units.optJSONObject(u);
            if (unit == null) continue;
            c.addView(unitHeader(unit, u));
            if (!expandedUnits.contains(u)) continue;
            JSONArray lessons = Data.arr(unit, "lessons");
            boolean seen = false;
            for (int k = 0; k < lessons.length(); k++) {
                JSONObject L = lessons.optJSONObject(k);
                if (L == null) continue;
                final String id = Data.s(L, "id");
                boolean isDone = P.isLessonDone(id);
                boolean unlocked = isDone || !seen;
                c.addView(lessonNode(L, isDone, unlocked));
                if (!isDone) seen = true;
            }
        }
    }

    /** 单元标题行（点击展开/收起该单元课程） */
    private View unitHeader(JSONObject unit, final int unitIdx) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setBackground(Ui.roundStroke(Ui.color(this, R.color.bgSoft),
                Ui.color(this, R.color.line), Ui.dp(this, 1), Ui.dp(this, 10)));
        row.setPadding(Ui.dp(this, 12), Ui.dp(this, 10), Ui.dp(this, 12), Ui.dp(this, 10));
        LinearLayout.LayoutParams rlp = Ui.lpMatch();
        rlp.setMargins(0, Ui.dp(this, 12), 0, Ui.dp(this, 8));
        row.setLayoutParams(rlp);

        boolean open = expandedUnits.contains(unitIdx);
        TextView title = Ui.tv(this, (open ? "▾ " : "▸ ") + "第 " + Data.i(unit, "number")
                + " 单元 · " + Data.s(unit, "title"), 16, R.color.ink, true);
        title.setLayoutParams(Ui.lpWeight(1f));
        row.addView(title);
        row.addView(Ui.tv(this, "展开", 12, R.color.secondary, true));
        row.setClickable(true);
        row.setFocusable(true);
        row.setOnClickListener(v -> {
            if (expandedUnits.contains(unitIdx)) expandedUnits.remove(unitIdx);
            else expandedUnits.add(unitIdx);
            rebuild();
        });
        return row;
    }

    private LinearLayout lessonNode(final JSONObject L, boolean isDone, boolean unlocked) {
        final String id = Data.s(L, "id");
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout.LayoutParams rlp = Ui.lpMatch();
        rlp.setMargins(0, 0, 0, Ui.dp(this, 10));
        row.setLayoutParams(rlp);

        // 节点圆
        TextView node = new TextView(this);
        int n = Ui.dp(this, 40);
        node.setWidth(n); node.setHeight(n);
        node.setGravity(Gravity.CENTER);
        node.setTextSize(16);
        if (isDone) { node.setText("✓"); node.setTextColor(Ui.color(this, R.color.card));
            node.setBackground(Ui.round(Ui.color(this, R.color.primary), Ui.dp(this, 20))); }
        else if (!unlocked) { node.setText("🔒"); node.setTextSize(14);
            node.setBackground(Ui.round(Ui.color(this, R.color.swan), Ui.dp(this, 20))); }
        else { node.setText(String.valueOf(P.getStars(id) == 0 ? "▶" : "★"));
            node.setTextColor(Ui.color(this, R.color.primary));
            node.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                    Ui.color(this, R.color.primary), Ui.dp(this, 2), Ui.dp(this, 20))); }
        LinearLayout.LayoutParams nlp = new LinearLayout.LayoutParams(n, n);
        nlp.setMargins(0, 0, Ui.dp(this, 12), 0);
        node.setLayoutParams(nlp);
        row.addView(node);

        // 课程卡
        LinearLayout card = Ui.card(this, R.color.card, 12);
        card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                Ui.color(this, R.color.line), Ui.dp(this, 2), Ui.dp(this, 14)));
        card.setLayoutParams(Ui.lpWeight(1f));
        String title = Data.s(L, "title");
        if (title.contains("[object Object]")) title = "本节课";
        card.addView(Ui.tv(this, title, 15, unlocked ? R.color.ink : R.color.hare, true));
        card.addView(Ui.gap(this, 4));
        LinearLayout sub = new LinearLayout(this);
        sub.setOrientation(LinearLayout.HORIZONTAL);
        sub.setGravity(Gravity.CENTER_VERTICAL);
        TextView qc = Ui.tv(this, Data.questionCount(L) + " 题", 13, R.color.inkLight, false);
        sub.addView(qc);
        if (isDone) {
            sub.addView(Ui.hgap(this, 10));
            sub.addView(Ui.stars(this, P.getStars(id), 3));
        } else if (!unlocked) {
            sub.addView(Ui.hgap(this, 10));
            sub.addView(Ui.tv(this, "未解锁", 13, R.color.hare, false));
        }
        card.addView(sub);

        if (unlocked) {
            card.setClickable(true); card.setFocusable(true);
            card.setOnClickListener(v -> {
                Intent in = new Intent(this, LessonActivity.class);
                in.putExtra("bookId", bookId);
                in.putExtra("lessonId", id);
                startActivity(in);
            });
        }
        row.addView(card);
        return row;
    }
}
