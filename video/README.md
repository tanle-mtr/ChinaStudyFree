# 聪聪学堂 Remotion 宣传片

本地只写源码，**所有打包、逐帧渲染、拼接混音都在 GitHub Actions 上跑**（本机性能差，本地跑 Remotion 约 1 fps 且容易内存吃紧）。

## 成片

成品视频规格：1920×1080 / 30fps / 精确 31.0 秒 / H.264 + AAC 48kHz 立体声配乐（loudnorm -14 LUFS 标准化）。
首次云端正式渲染（4 分片并行）仅耗时约 3 分钟；本机全程只做写代码、看关键帧与下载成片。

- GitHub Release（tag `promo-video`）：资产 `ChinaStudyFree-Promo-1080p.mp4`
- 或 GitHub Actions 运行记录中的 Artifact `promo-video-final`

## 场景结构（src/scenes/）

| 场景 | 时长 | 内容 |
| --- | --- | --- |
| SceneIntro | 4.5s | 猫头鹰 Logo 弹入、光环脉冲、「聪聪学堂」渐变主标题、四个卖点标签 |
| ScenePlatforms | 5s | 四端卡片（Web / 桌面 / 安卓原生 / iOS）+ 四学段（小学 / 初中 / 高中 / 大学） |
| SceneTeachThenQuiz | 6s | 左「课前小课堂」三步讲解 → 右随堂练习作答判对 + XP 飘字（先教学后提问） |
| SceneNumbers | 5s | 数字滚动：148 本教材 / 3412 节小课 / 13450 道题 + 出版社版本 + 离线可用 |
| SceneGamification | 5s | 游戏化六宫格（经验 / 红心 / 宝石 / 错题 / 联赛 / 云同步）+ 隐私与 GitHub 登录 |
| SceneOutro | 5.5s | 收尾 CTA：三大承诺、GitHub 地址与 Star 按钮 |

## 重新生成（改文案 / 改画面后）

### 1. 若改了文案，重新生成字体子集

字体是 OFL 开源的 Noto Sans SC 子集（只含源码里用到的字，各约 180KB），改文案后重跑一次即可（自动扫描 `src/` 下所有文字）：

```bash
# 原始字体（OFL）：https://github.com/google/fonts/raw/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf
# 本机需带 fontTools 的 Python310：
"C:/Users/Administrator/AppData/Local/Programs/Python/Python310/python.exe" \
  video/scripts/subset_font.py <原始字体路径.ttf>
```

### 2. 提交并推送

```bash
git add video/
git commit -m "feat(video): 更新宣传片内容"
git push
```

### 3. 云端运行（两条 workflow，均为手动触发）

1. **关键帧预审**（可选但推荐，1–2 分钟）：在 Actions 里运行 `宣传片关键帧预审（Remotion）`，跑完下载 Artifact `video-keyframes` 检查字形和排版。
2. **正式渲染**：在 Actions 里运行 `宣传片正式渲染（Remotion 云端分片）`：
   - 4 个并行 runner 各渲染约 1/4 帧数（无声画面，`concurrency: 2`）
   - `assemble` 任务把 4 段拼成完整视频，混入 `public/audio/bgm.mp3` 并用 `loudnorm` 标准化到 -14 LUFS
   - 自动上传到 GitHub Release `promo-video`（并生成 Artifact `promo-video-final`）

命令行触发：

```bash
gh workflow run video-preview.yml --ref main
gh workflow run video-render.yml --ref main
```

## 素材说明

- `public/logo.png`：项目品牌图标（`app-icon-source.png`）。
- `public/fonts/*.ttf`：Noto Sans SC（SIL Open Font License）子集，经 `FontLoader` 用 `FontFace` + `delayRender` 预载，确保 Linux 云端渲染不缺字。
- `public/audio/bgm.mp3`：`scripts/gen_bgm.mjs` 用纯数学波形合成（C 大调 114 BPM，含和弦 pad、琶音、贝斯、鼓组与回声），零版权风险，可随意发布或商用。
- 图标全部为内联 SVG，不使用 emoji（避免 Linux 渲染缺字）。

## 本机小贴士

如果本机 `git push` / `gh` 卡住，多半是 Steam++ 本地加速器的反代抽风（hosts/DNS 把 github.com 指向 127.0.0.1）。重试几次短超时命令即可绕过，无需改动系统代理或加速器配置。
