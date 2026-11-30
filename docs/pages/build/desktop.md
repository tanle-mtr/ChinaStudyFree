---
title: 桌面端 (Tauri)
---

`apps/desktop` 使用 Tauri v2，内嵌 Node AI 服务。

## 完整构建

```bash
cd apps/desktop
npm i
npx tauri build
```

产物在 `release/windows/`：

| 文件 | 说明 |
| --- | --- |
| `聪聪学堂-安装程序-0.1.0-x64.exe` | NSIS 安装向导（开始菜单 / 桌面快捷方式 / 卸载项） |
| `聪聪学堂-安装程序-0.1.0-x64.msi` | MSI 包（WiX，zh-CN），供组策略 / 企业分发 |
| `聪聪学堂-便携版-0.1.0.zip` | 免安装绿色版（含 `web/out` 静态站） |

## 仅重打包安装器

只改了资源或服务端、前端未变时，可跳过重新编译：

```bash
cd apps/desktop && npx tauri bundle -b nsis,msi
```

## 便携包

```bash
bash scripts/package-desktop.sh
```

产出 `release/desktop/`：exe + 内嵌 Node + 服务端 + 启动脚本 + 说明。

## 系统托盘

桌面版启动后常驻系统托盘：

- 左键单击 → 唤出主窗口
- 右键菜单 → 显示主界面 / 浏览器打开 / 日志 / 退出
- 点窗口「×」= 最小化到托盘（后台继续运行），真正退出走托盘菜单

任何退出路径（托盘退出 / 系统注销 / `ExitRequested`）都会回收内嵌 Node AI 服务子进程。拉起前先探活 `127.0.0.1:8787/api/health`，避免 `EADDRINUSE`。

日志位置：`%LOCALAPPDATA%\ChinaStudyFree\logs\ai-server.log`（用户级目录，安装到 Program Files 时普通用户也可写）。

## 子进程静默启动

`main.rs` 中所有 spawn 走 `quiet_command()`（Windows `CREATE_NO_WINDOW = 0x0800_0000`），运行期不弹 node.exe 黑窗。
