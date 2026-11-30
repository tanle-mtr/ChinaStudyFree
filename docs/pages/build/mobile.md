---
title: 移动端 (Capacitor)
---

`apps/mobile` 使用 Capacitor 6 封装安卓 / iOS。

## 安卓

```bash
cd apps/mobile
npx cap sync android
cd android && ./gradlew assembleRelease bundleRelease
```

产物在 `release/android/`：签名 APK + AAB。

::: warning
仓库内是**演示签名密钥**（`apps/mobile/android/keystore/` + `keystore.properties`）。正式上架请替换为自有私钥并妥善备份。
:::

## iOS

```bash
npx cap add ios
npx cap sync
npx cap build ios
```

归档 IPA 需要 macOS + Xcode + 签名；CI 可产未签名 IPA。Windows 上无法运行 `xcodebuild` / CocoaPods，只能生成「工程 + 资源」：

```bash
cd apps/mobile && npm run sync:ios
npx cap open ios
```

## 纯原生安卓

仓库内另有 `apps/native-android/`，是**纯原生 Java 安卓实现**：

- 零依赖（无 AndroidX / AppCompat / Kotlin / Compose / WebView）
- 仅申请 `INTERNET` 权限，其余功能 100% 离线
- 自定义 UI 与游戏化状态模型，数值与 web / iOS 双端一致
- 数据从 `apps/web/public/data/` 转换，构建期 LaTeX → 可读文本

::: tip
安卓交付走 `apps/native-android/`。Capacitor 主要用于 iOS；CI 也只执行 `cap sync ios`。
:::

## 构建坑

- 安卓发布签名使用仓库内演示密钥，正式分发必须替换
- debug APK 与 release 签名不同，安装前需先卸载旧包
- 纯原生端构建需 JDK 21（默认 JDK 25 不行）
