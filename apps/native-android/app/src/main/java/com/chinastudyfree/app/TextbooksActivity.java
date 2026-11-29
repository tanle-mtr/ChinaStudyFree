package com.chinastudyfree.app;

import android.content.Intent;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** 教材中心：对标 web 的 /textbooks/，按学段列出全部年级入口。 */
public class TextbooksActivity extends BaseActivity {

    private static final String[] STAGE_NAMES = {"小学", "初中", "高中", "大学"};

    @Override
    protected String activeNav() { return "textbooks"; }

    @Override
    protected void buildContent(LinearLayout c) {
        JSONObject idx = Data.index(this);
        int[] accents = {R.color.primary, R.color.secondary, R.color.cardinal, R.color.warning};

        LinearLayout head = Ui.card(this, R.color.brandPale, 16);
        head.addView(Ui.tv(this, "📚 教材中心", 20, R.color.ink, true));
        head.addView(Ui.gap(this, 6));
        head.addView(Ui.tv(this, Data.i(idx, "totalBooks") + " 本教材 · "
                + Data.i(idx, "totalLessons") + " 节小课 · "
                + Data.i(idx, "totalQuestions") + " 道题", 13, R.color.brandDark, false));
        c.addView(head);

        JSONArray grades = Data.arr(idx, "grades");
        for (int si = 0; si < STAGE_NAMES.length; si++) {
            final String stageKey = stageKeyOf(si);
            List<JSONObject> list = new ArrayList<>();
            for (int k = 0; k < grades.length(); k++) {
                JSONObject g = grades.optJSONObject(k);
                if (g != null && stageKey.equals(Data.s(g, "stage"))) list.add(g);
            }
            if (list.isEmpty()) continue;

            c.addView(Ui.section(this, STAGE_NAMES[si]));
            for (int k = 0; k < list.size(); k++) {
                final JSONObject g = list.get(k);
                LinearLayout card = Ui.card(this, R.color.card, 14);
                card.setBackground(Ui.roundStroke(Ui.color(this, R.color.card),
                        Ui.color(this, accents[si]), Ui.dp(this, 2), Ui.dp(this, 14)));
                card.addView(Ui.tv(this, Data.s(g, "name"), 18, R.color.ink, true));
                card.addView(Ui.gap(this, 4));
                card.addView(Ui.tv(this, Data.i(g, "books") + " 本教材 ›", 13, R.color.inkLight, false));
                card.setClickable(true);
                card.setFocusable(true);
                card.setOnClickListener(v -> {
                    Intent in = new Intent(this, GradeActivity.class);
                    in.putExtra("grade", Data.i(g, "grade"));
                    startActivity(in);
                });
                c.addView(card);
            }
        }
    }

    private String stageKeyOf(int i) {
        switch (i) { case 0: return "primary"; case 1: return "middle";
            case 2: return "high"; default: return "college"; }
    }
}
