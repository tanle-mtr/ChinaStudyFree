package com.chinastudyfree.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

/**
 * 无界面 Activity：接收 GitHub OAuth 的 deep link 回跳
 * chinastudyfree://oauth?login=ok&token=...&user=...
 * 保存会话后跳回云端同步页。
 */
public class OAuthCallbackActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handle(getIntent());
        finish();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handle(intent);
        finish();
    }

    private void handle(Intent intent) {
        if (intent == null || intent.getData() == null) { fail("无效回跳"); return; }
        Uri u = intent.getData();
        String status = u.getQueryParameter("login");
        if ("error".equals(status)) {
            String reason = u.getQueryParameter("reason");
            fail("登录失败：" + (reason == null ? "未知原因" : reason));
            return;
        }
        String token = u.getQueryParameter("token");
        if (token == null || token.isEmpty()) { fail("未收到登录凭据"); return; }
        String login = u.getQueryParameter("user");
        CloudSync.saveGithubLogin(this, token, login == null ? "" : login);
        Toast.makeText(this, "GitHub 登录成功：" + (login == null ? "" : login), Toast.LENGTH_SHORT).show();
        // 立即把云端存档拉下来（后台线程）
        CloudSync.download(this, new CloudSync.Callback() {
            @Override public void onSuccess(org.json.JSONObject data) {
                runOnUiThread(() -> Toast.makeText(OAuthCallbackActivity.this, "云端存档已同步到本机", Toast.LENGTH_SHORT).show());
            }
            @Override public void onError(String message) {
                // 云端还没有存档属正常情况，不打扰用户
            }
        });
        Intent i = new Intent(this, CloudSyncActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
    }

    private void fail(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
        Intent i = new Intent(this, CloudSyncActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
    }
}
