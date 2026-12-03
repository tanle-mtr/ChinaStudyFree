---
title: 下载安装包
---

## 最新发布

当前最新版本以 [GitHub Releases](https://github.com/tanle-mtr/ChinaStudyFree/releases/latest) 为准（安卓原生端已迭代到 **v3.7.4**，桌面端版本见对应 Release 标签）。所有安装包均附 SHA256 校验和。应用内「检查更新」会自动比对最新版。

::: tip
GitHub 会去除资产文件名中的非 ASCII 字符，因此下载文件使用英文名，产品名称仍为「聪聪学堂」。
:::

## 安卓

| 文件 | 说明 | 大小 |
| --- | --- | --- |
| `ChinaStudyFree-Android-native-v<版本>.apk` | 纯原生安卓，发布签名，可直接侧载 | 约 1.7 MB |
| `ChinaStudyFree-Offline-TTS.zip` | 离线语音包（491 条精选音频），装好后无网也能朗读 | 5.1 MB |

安卓端是**纯原生 Java 实现**（零 WebView、零第三方依赖），仅申请 `INTERNET` 权限。应用内「设置 → 检查更新」会自动查询 GitHub 最新 Release，发现新版后从原站或镜像后台下载 APK。

::: tip 三端一致
网页版、桌面版与 iOS 版在「我的」页面同样提供**离线语音包**（下载后断网也能听真人朗读）与**检查更新**入口，功能与安卓端一致。iOS 安装包由 CI 在 macOS 上产出。
:::

::: warning
仓库内是演示签名密钥。正式上架请替换为自有私钥并妥善备份。
:::

## Windows

| 文件 | 说明 |
| --- | --- |
| `ChinaStudyFree-Desktop-v<版本>-x64.exe` | NSIS 安装向导（开始菜单 / 桌面快捷方式 / 卸载项） |
| `ChinaStudyFree-Desktop-v<版本>-x64.msi` | MSI 包（WiX，zh-CN），供组策略 / 企业批量分发 |
| `ChinaStudyFree-Portable-*.zip` | 免安装绿色版（解压即用，含静态站） |

桌面版基于 Tauri v2，内嵌 Node AI 服务，启动后常驻系统托盘。点窗口「×」是最小化到托盘，真正退出走托盘菜单。

## 离线部署

| 文件 | 说明 |
| --- | --- |
| `ChinaStudyFree-Offline-Bundle-*.zip` | 校园内网 / 离线部署包（含 `start.sh` / `start.ps1` / 静态站 / AI 后端） |

解压后启动，容器内 `:8787` 同时提供站点与 AI 接口。未配置 Key 时 AI 接口返回 501 优雅降级，不影响课程学习。

## 自己构建

见 [构建与打包](../build/) 章节：Web 静态站、桌面 Tauri、移动端、Docker 的完整命令与产物说明。

## 校验下载文件

```bash
# Windows PowerShell（把 <版本> 换成实际下载的文件名）
Get-FileHash .\ChinaStudyFree-Android-native-v<版本>.apk -Algorithm SHA256

# Linux / macOS
sha256sum ChinaStudyFree-Android-native-v<版本>.apk
```

将结果与 Release 页面附的 SHA256 比对，一致后再安装。
