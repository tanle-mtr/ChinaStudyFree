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
        // 迁移本机同步码下的云端存档到 GitHub 身份（后端保证不覆盖更新的档），
        // 避免用户之前的同步码存档变成「孤儿」。登录成功 != 自动覆盖本机进度：
        // 云端可能有旧档，本机可能有更新的未上传进度，跳到同步页让用户自主选择上传/下载。
        CloudSync.bindCodeAfterLogin(this, new CloudSync.Callback() {
            @Override public void onSuccess(org.json.JSONObject data) {}
            @Override public void onError(String message) {}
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
