#!/usr/bin/env node
/**
 * 云存档端到端往返测试：上传真实 BackupEnvelope v1 → 下载 → 逐字段比对。
 *
 * 不只是测 API 返回 200，而是验证「存进去的内容能原样取回」，
 * 并用 @cstf/core 的 validateBackup 校验信封格式（与 Web/iOS 导入时同一套逻辑）。
 *
 * 用法：node scripts/test-cloud-roundtrip.mjs
 * 网络抖动时会重试（本机 curl 实测要重试 3-8 次）。
 */
import { validateBackup } from "../packages/core/src/backup.ts";

const API = "https://api.tanle.cc.cd";
const code = `csf-RT${Date.now()}`;
const H = { "X-Sync-Code": code, "Content-Type": "application/json" };

async function api(path, opts = {}) {
  for (let i = 0; i < 10; i++) {
    try {
      const res = await fetch(API + path, {
        ...opts,
        headers: { ...H, ...(opts.headers ?? {}) },
        signal: AbortSignal.timeout(15000),
      });
      return await res.json();
    } catch (e) {
      if (i === 9) throw e;
      await new Promise(r => setTimeout(r, 800));
    }
  }
}

// 真实结构的存档：中文、emoji、各类进度字段
const envelope = {
  schema: "cstf-backup",
  version: 1,
  exportedAt: new Date().toISOString(),
  platform: "android",
  data: {
    xp: 12345,
    streak: 28,
    lastActiveDate: "2026-12-03",
    streakFreezes: 2,
    gems: 888,
    lifetimeGems: 4321,
    hearts: 5,
    dailyGoal: 50,
    completedLessons: {
      "g1up-u1-kp1": { stars: 3, accuracy: 0.98, completedAt: "2026-12-01T02:00:00.000Z" },
      "g7up-u2-kp3": { stars: 2, accuracy: 0.83, completedAt: "2026-12-02T09:30:00.000Z" },
    },
    completedReadings: { "reading:story:s1": "2026-12-02" },
    mistakesBank: [
      { lessonId: "g1up-u1-kp1", questionId: 7, box: 2, correctCount: 1, nextReviewDate: "2026-12-05" },
    ],
    claimedChests: { "chest-1": true },
    claimedStreakRewards: { "streak-7": true },
    claimedQuests: { "2026-12-03:earnXP-30": true },
    lastDailyRewardDate: "2026-12-03",
    unlockedAchievements: { "first-perfect": true },
    ownedCosmetics: { "skin_default": true },
    equipped: { mascotSkin: "skin_default", uiTheme: "theme_default", lessonBackdrop: "backdrop_default" },
    xpHistory: { "2026-12-01": 120, "2026-12-02": 200, "2026-12-03": 90 },
  },
};

console.log("=== 云存档往返测试 ===");
console.log(`同步码: ${code}（测试后自动删除）`);

// 1. 校验本地信封合法（与 Web 导入同一套逻辑）
const local = validateBackup(envelope);
if (!local.ok) { console.error("❌ 本地信封校验失败:", local.errors); process.exit(1); }
console.log(`✅ 本地信封校验通过（platform: ${local.data?.platform}）`);

// 2. 首次下载应为空
const before = await api("/api/snapshot");
console.log(before.ok === false ? "✅ 首次下载正确返回「云端还没有存档」" : "⚠️ 云端已有存档（码碰撞？）");

// 3. 上传
const up = await api("/api/snapshot", {
  method: "POST",
  body: JSON.stringify(envelope),
});
if (!up.ok) { console.error("❌ 上传失败:", up); process.exit(1); }
console.log(`✅ 上传成功（updatedAt=${up.updatedAt}, identity=${up.identity}）`);

// 4. 下载并逐字段比对
const down = await api("/api/snapshot");
if (!down.ok) { console.error("❌ 下载失败:", down); process.exit(1); }
const remote = validateBackup(down.envelope);
if (!remote.ok) { console.error("❌ 下载信封校验失败:", remote.errors); process.exit(1); }

const checks = [
  ["xp", envelope.data.xp, remote.data.data.xp],
  ["streak", envelope.data.streak, remote.data.data.streak],
  ["gems", envelope.data.gems, remote.data.data.gems],
  ["lifetimeGems", envelope.data.lifetimeGems, remote.data.data.lifetimeGems],
  ["completedLessons", JSON.stringify(envelope.data.completedLessons), JSON.stringify(remote.data.data.completedLessons)],
  ["mistakesBank", JSON.stringify(envelope.data.mistakesBank), JSON.stringify(remote.data.data.mistakesBank)],
  ["equipped", JSON.stringify(envelope.data.equipped), JSON.stringify(remote.data.data.equipped)],
  ["xpHistory", JSON.stringify(envelope.data.xpHistory), JSON.stringify(remote.data.data.xpHistory)],
  ["platform", "android", remote.data.platform],
];
let allOk = true;
for (const [name, expected, actual] of checks) {
  const ok = expected === actual;
  console.log(`${ok ? "✅" : "❌"} ${name}: ${ok ? "一致" : `期望 ${expected} / 实际 ${actual}`}`);
  if (!ok) allOk = false;
}

// 5. 乐观锁：旧时间戳应被拒绝
const conflict = await api(`/api/snapshot?expectedUpdatedAt=1`, {
  method: "POST", body: JSON.stringify(envelope),
});
console.log(conflict.conflict === true ? "✅ 乐观锁正确拒绝过期时间戳" : `❌ 乐观锁失效: ${JSON.stringify(conflict)}`);
if (conflict.conflict !== true) allOk = false;

// 6. 清理测试存档
const del = await api("/api/snapshot", { method: "DELETE" });
console.log(del.ok ? "✅ 测试存档已清理" : `⚠️ 清理失败: ${JSON.stringify(del)}`);

console.log(allOk ? "\n🎉 云存档往返完整通过" : "\n❌ 存在不一致，请检查");
process.exit(allOk ? 0 : 1);
