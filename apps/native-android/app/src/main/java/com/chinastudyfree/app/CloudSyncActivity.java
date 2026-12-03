package com.chinastudyfree.app;

import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * 云同步设置页：同步码 / 上传 / 下载 / 删除 / 自动同步。
 * 与 Web「我的 → 云端同步」功能对齐（安卓端用同步码，Web 另有 GitHub 登录）。
 */
public class CloudSyncActivity extends BaseActivity {

    private static final String PREFS = "csf_cloud";
    private static final String KEY_AUTO = "auto_sync";
    private SharedPreferences sp;
    private TextView status;
    private boolean busy = false;
    /** 同步码是备用方案，默认折叠，避免用户误以为必须手输 token */
    private boolean showCodeSection = false;

    @Override
    protected boolean useBack() { return true; }
    @Override
    protected boolean useBottomNav() { return false; }
    @Override
    protected String titleText() { return "云端同步"; }

    private static boolean autoEnabled(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_AUTO, false);
    }

    @Override
    protected void buildContent(LinearLayout c) {
        sp = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String code = CloudSync.getCode(this);
        boolean gh = CloudSync.isGithubLoggedIn(this);

        c.addView(Ui.tv(this, "授权登录后换设备进度自动回来，无需记任何码；离线学习完全不受影响。",
                14, R.color.inkLight, false));
        c.addView(Ui.gap(this, 12));

        // GitHub 授权登录 —— 主路径，一键完成
        if (gh) {
            LinearLayout ghCard = Ui.rowCard(this, R.color.card, 14);
            TextView ghLabel = Ui.tv(this, "🐙 GitHub 已登录", 14, R.color.ink, true);
            ghLabel.setLayoutParams(Ui.lpWeight(1f));
            ghCard.addView(ghLabel);
            TextView ghValue = Ui.tv(this,
                    CloudSync.getLogin(this).isEmpty() ? "已授权" : CloudSync.getLogin(this),
                    13, R.color.primary, true);
            ghCard.addView(ghValue);
            c.addView(ghCard);
            c.addView(Ui.gap(this, 8));
            TextView ghOut = Ui.button(this, "退出登录",
                    R.color.cardinal, R.color.dangerDark, R.color.card, 14);
            ghOut.setOnClickListener(v -> {
                CloudSync.logoutGithub(this);
                Ui.toast(this, "已退出 GitHub 登录（本机进度未变）");
                rebuild();
            });
            c.addView(ghOut);
        } else {
            TextView ghLogin = Ui.button(this, "🐙 一键授权登录（推荐）",
                    R.color.primary, R.color.primaryDark, R.color.card, 16);
            ghLogin.setOnClickListener(v -> startGithub());
            c.addView(ghLogin);
            c.addView(Ui.gap(this, 6));
            c.addView(Ui.tv(this, "用 GitHub 账号同步，换设备不用输任何码",
                    12, R.color.inkLight, false));
        }
        c.addView(Ui.gap(this, 14));

        // 同步码：备用方案，默认折叠
        TextView toggle = Ui.tv(this,
                (showCodeSection ? "▾" : "▸") + " 同步码（无 GitHub 账号时再用）"
                        + (code.length() >= 6 ? " · 已设置" : ""),
                13, R.color.inkLight, true);
        toggle.setOnClickListener(v -> { showCodeSection = !showCodeSection; rebuild(); });
        c.addView(toggle);
        if (showCodeSection) {
            c.addView(Ui.gap(this, 8));
            LinearLayout idCard = Ui.rowCard(this, R.color.card, 14);
            TextView idLabel = Ui.tv(this, "当前同步码", 14, R.color.inkLight, false);
            idLabel.setLayoutParams(Ui.lpWeight(1f));
            idCard.addView(idLabel);
            TextView idValue = Ui.tv(this,
                    code.isEmpty() ? "未设置" : code.substring(0, Math.min(8, code.length())) + "…",
                    14, code.isEmpty() ? R.color.inkLight : R.color.primary, true);
            idCard.addView(idValue);
            c.addView(idCard);
            c.addView(Ui.gap(this, 8));

            LinearLayout idBtns = new LinearLayout(this);
            idBtns.setOrientation(LinearLayout.HORIZONTAL);
            TextView setBtn = Ui.button(this, "设置同步码", R.color.primary, R.color.primaryDark, R.color.card, 14);
            setBtn.setLayoutParams(Ui.lpWeight(1f));
            setBtn.setOnClickListener(v -> askCode());
            idBtns.addView(setBtn);
            idBtns.addView(Ui.hgap(this, 8));
            TextView randBtn = Ui.button(this, "随机生成", R.color.secondary, R.color.secondaryDark, R.color.card, 14);
            randBtn.setLayoutParams(Ui.lpWeight(1f));
            randBtn.setOnClickListener(v -> {
                String generated = CloudSync.randomCode();
                CloudSync.setCode(this, generated);
                Ui.toast(this, "已生成同步码，请牢记（也可复制给其它设备）");
                showCode(generated);
                rebuild();
            });
            idBtns.addView(randBtn);
            c.addView(idBtns);
        }

        c.addView(Ui.gap(this, 14));
        c.addView(Ui.section(this, "同步"));

        LinearLayout ops = new LinearLayout(this);
        ops.setOrientation(LinearLayout.HORIZONTAL);
        TextView up = Ui.button(this, "上传进度", R.color.primary, R.color.primaryDark, R.color.card, 14);
        up.setLayoutParams(Ui.lpWeight(1f));
        up.setOnClickListener(v -> doUpload(false));
        ops.addView(up);
        ops.addView(Ui.hgap(this, 8));
        TextView down = Ui.button(this, "下载进度", R.color.secondary, R.color.secondaryDark, R.color.card, 14);
        down.setLayoutParams(Ui.lpWeight(1f));
        down.setOnClickListener(v -> doDownload());
        ops.addView(down);
        c.addView(ops);

        c.addView(Ui.gap(this, 8));
        TextView del = Ui.ghostButton(this, "删除云端存档", R.color.danger);
        del.setOnClickListener(v -> confirmDelete());
        c.addView(del);

        c.addView(Ui.gap(this, 14));
        c.addView(Ui.section(this, "自动同步"));

        LinearLayout autoCard = Ui.rowCard(this, R.color.card, 14);
        TextView autoLabel = Ui.tv(this, "进度/积分变动时自动上传", 14, R.color.ink, true);
        autoLabel.setLayoutParams(Ui.lpWeight(1f));
        autoCard.addView(autoLabel);
        final TextView autoSwitch = Ui.tv(this, autoEnabled(this) ? "已开启" : "已关闭", 14,
                autoEnabled(this) ? R.color.primary : R.color.inkLight, true);
        autoCard.setOnClickListener(v -> {
            boolean next = !autoEnabled(this);
            sp.edit().putBoolean(KEY_AUTO, next).apply();
            Ui.toast(this, next ? "已开启自动同步（离开学习页时上传）" : "已关闭自动同步");
            rebuild();
            if (next) doUpload(true);
        });
        autoCard.addView(autoSwitch);
        c.addView(autoCard);

        c.addView(Ui.gap(this, 10));
        status = Ui.tv(this, statusText(), 13, R.color.inkLight, false);
        status.setGravity(Gravity.CENTER);
        c.addView(status);

        c.addView(Ui.gap(this, 8));
        c.addView(Ui.tv(this, "提示：同步码只以哈希上传；服务端不保存明文身份。",
                12, R.color.inkLight, false));
    }

    private String statusText() {
        if (!CloudSync.hasIdentity(this)) return "未登录云端身份 — 学习进度仅存本机";
        if (CloudSync.isGithubLoggedIn(this)) {
            String who = CloudSync.getLogin(this);
            return "GitHub 已登录" + (who.isEmpty() ? "" : " @" + who)
                    + " — 与其它端共用云端存档";
        }
        long remote = CloudSync.lastRemoteAt(this);
        if (remote == 0) return "云端还没有存档，点「上传进度」创建";
        return "云端更新于 " + new SimpleDateFormat("MM-dd HH:mm", Locale.getDefault()).format(new Date(remote));
    }

    private void setStatus(String s) { if (status != null) status.setText(s); }

    /** 走系统浏览器打开 GitHub 授权；回调由 OAuthCallbackActivity 接收 */
    private void startGithub() {
        setStatus("正在准备 GitHub 授权…");
        CloudSync.startGithubLogin(this, new CloudSync.Callback() {
            @Override public void onSuccess(JSONObject data) {
                String url = data.optString("url", "");
                if (url.isEmpty()) { Ui.toast(CloudSyncActivity.this, "授权地址为空"); return; }
                try {
                    android.content.Intent i = new android.content.Intent(
                            android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url));
                    i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    Ui.toast(CloudSyncActivity.this, "无法打开浏览器，请安装浏览器后重试");
                }
            }
            @Override public void onError(String message) {
                Ui.toast(CloudSyncActivity.this, "授权失败：" + message);
            }
        });
    }

    private void askCode() {
        final EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_TEXT);
        input.setHint("6-64 位字母数字或 _ -");
        input.setText(CloudSync.getCode(this));
        input.setSelection(input.getText().length());
        new AlertDialog.Builder(this)
                .setTitle("设置同步码")
                .setMessage("其它设备输入同一个码即可同步进度")
                .setView(input)
                .setPositiveButton("保存", (d, w) -> {
                    String v = input.getText().toString().trim();
                    if (!CloudSync.validCode(v)) { Ui.toast(this, "同步码需 6-64 位字母数字或 _ -"); return; }
                    CloudSync.setCode(this, v);
                    Ui.toast(this, "已保存");
                    rebuild();
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void showCode(String code) {
        new AlertDialog.Builder(this)
                .setTitle("请记下同步码")
                .setMessage(code)
                .setPositiveButton("知道了", null)
                .show();
    }

    private void doUpload(final boolean silent) {
        if (!CloudSync.hasIdentity(this)) { if (!silent) Ui.toast(this, "请先一键授权登录，或展开下方同步码"); return; }
        if (busy) return;
        busy = true;
        if (!silent) setStatus("正在上传…");
        CloudSync.autoUpload(this, new CloudSync.Callback() {
            @Override public void onSuccess(JSONObject data) {
                runOnUiThread(() -> {
                    busy = false;
                    setStatus(silent ? statusText() : "上传成功");
                    if (!silent) Ui.toast(CloudSyncActivity.this, "进度已上传到云端");
                });
            }
            @Override public void onError(String message) {
                runOnUiThread(() -> {
                    busy = false;
                    setStatus(silent ? statusText() : "上传失败：" + message);
                    if (!silent) Ui.toast(CloudSyncActivity.this, "上传失败：" + message);
                });
            }
        });
    }

    private void doDownload() {
        if (!CloudSync.hasIdentity(this)) { Ui.toast(this, "请先登录 GitHub 或设置同步码"); return; }
        if (busy) return;
        busy = true;
        setStatus("正在下载…");
        CloudSync.download(this, new CloudSync.Callback() {
            @Override public void onSuccess(JSONObject data) {
                try {
                    final JSONObject env = data.optJSONObject("envelope");
                    if (env == null) throw new Exception("云端存档格式不正确");
                    runOnUiThread(() -> {
                        int n = P.importEnvelope(env);
                        busy = false;
                        if (n == 0) { Ui.toast(CloudSyncActivity.this, "存档字段不兼容，未导入"); return; }
                        Ui.toast(CloudSyncActivity.this, "云端进度已导入，共 " + n + " 项");
                        setStatus("下载成功，进度已更新");
                    });
                } catch (Exception e) {
                    runOnUiThread(() -> {
                        busy = false;
                        Ui.toast(CloudSyncActivity.this, e.getMessage());
                    });
                }
            }
            @Override public void onError(String message) {
                runOnUiThread(() -> {
                    busy = false;
                    setStatus("下载失败：" + message);
                    Ui.toast(CloudSyncActivity.this, "下载失败：" + message);
                });
            }
        });
    }

    private void confirmDelete() {
        if (!CloudSync.hasIdentity(this)) { Ui.toast(this, "请先登录 GitHub 或设置同步码"); return; }
        new AlertDialog.Builder(this)
                .setTitle("删除云端存档？")
                .setMessage("只删除云端副本，本机学习进度不受影响")
                .setPositiveButton("删除", (d, w) -> {
                    CloudSync.remove(this, new CloudSync.Callback() {
                        @Override public void onSuccess(JSONObject data) {
                            runOnUiThread(() -> { Ui.toast(CloudSyncActivity.this, "云端存档已删除"); rebuild(); });
                        }
                        @Override public void onError(String message) {
                            runOnUiThread(() -> Ui.toast(CloudSyncActivity.this, "删除失败：" + message));
                        }
                    });
                })
                .setNegativeButton("取消", null)
                .show();
    }

    @Override
    protected void onPause() {
        super.onPause();
        // 离开页面时若开启自动同步则上传一次（Progress.flush 保证状态已落盘）
        if (autoEnabled(this) && CloudSync.hasIdentity(this)) {
            P.flush();
            CloudSync.autoUpload(this, new CloudSync.Callback() {
                @Override public void onSuccess(JSONObject data) {}
                @Override public void onError(String message) {}
            });
        }
    }
}
