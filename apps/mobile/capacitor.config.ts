import type { CapacitorConfig } from "@capacitor/core";

/**
 * Capacitor 配置（iOS 交付端）。
 *
 * - 安卓 v3 已改为纯原生（apps/native-android），不再使用 Capacitor；
 * - iOS 使用与 Web / 桌面完全相同的 Next.js 静态导出（apps/web/out），
 *   这样离线语音包、检查更新、教学卡、过渡动画等能力三端同源。
 *   WKWebView 为现代内核，不会出现当年老安卓 WebView 的水合白屏问题。
 *
 * 构建流程（CI 的 iOS job 同此）：
 *   npm run build:data && npm run build:web
 *   cd apps/mobile && npx cap sync ios
 *   cd ios/App && xcodebuild ...
 */
const config: CapacitorConfig = {
  appId: "com.chinastudyfree.app",
  appName: "聪聪学堂",
  webDir: "../web/out",
  server: {
    // 使用 https scheme，避免 WebView 混合内容限制
    androidScheme: "https",
    iosScheme: "https",
  },
  plugins: {},
};

export default config;
