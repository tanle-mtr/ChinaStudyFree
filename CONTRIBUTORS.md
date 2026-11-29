# 贡献者 / Contributors

感谢每一位为聪聪学堂（ChinaStudyFree）贡献代码、报告问题、补充教材内容的朋友。
本项目是完全免费、无广告、无内购的公益开源项目（MIT 许可证），一切改进都服务于「让每一个中国孩子都能平等地学习」。

## 🌟 社区贡献者（Pull Request）

以下贡献者通过 Pull Request 改进了本项目，其建议已被采纳并合入主线：

| 贡献者 | 贡献内容 | 相关 PR |
| --- | --- | --- |
| [@lcradio](https://github.com/lcradio) | 修复选择题答案判分缺陷：当答案直接存选项内容且以字母开头时（如 `an apple` / `a apple`），会被误判为选项 A，导致必须选错。三端（Web / iOS / core）判分逻辑同步修复，并补充 5 个回归测试用例 | [#19](https://github.com/tanle-mtr/ChinaStudyFree/pull/19) |
| [@gqipan](https://github.com/Qipan-G) | 服务端 AI / TTS 请求边界安全加固：请求体限制与关闭压缩解压、参数类型与长度校验、TTS 并发上限与 429 限流、内部错误详情不再外泄 | [#17](https://github.com/tanle-mtr/ChinaStudyFree/pull/17) |

## 📚 内容与数据致谢

- 教材结构数据来自 [TapXWorld/ChinaTextbook](https://github.com/TapXWorld/ChinaTextbook)（开源教材库，仅供学习使用；全部题目为 AI 原创，不搬运教材原题）
- 前端改编自 [caiyanqi/ChinaStudyFree](https://github.com/caiyanqi/ChinaTextbookStudyFree)
- 免费语音兜底方案参考 [rany2/edge-tts](https://github.com/rany2/edge-tts)（MIT），使用微软 Edge 朗读公共服务，请遵守其服务条款
- 各学段互动课程内容由仓库内脚本生成（`npm run gen:content`），并经 `npm run validate:quizzes` 全量校验（答案必在选项内、选项不重复、判断题答案合法）

## 🤖 自动化

- [Dependabot](https://github.com/apps/dependabot) —— 持续跟进依赖更新与安全公告

## 🐛 问题反馈者

特别感谢以下用户通过 Issue 报告了安卓端白屏问题，直接推动我们完成了「彻底替换 WebView 内核」这一重大改造：

- [@youwozaigithub](https://github.com/youwozaigithub) —— 红米 K70（澎湃 1）上「进入学习后界面不显示任何内容」
- [@newtd](https://github.com/newtd) —— 荣耀 100 Pro / 安卓 16 上「只有底部栏、其他空白、点击无反应」
- [@duwei54](https://github.com/duwei54) —— 补充反馈小米手机同样现象
- [@JohnnyZhang0628](https://github.com/JohnnyZhang0628) —— 补充确认

---

## 如何参与贡献

请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。简单来说：

1. 提交 Issue 描述问题或建议（带上机型、系统版本、复现步骤）
2. 从 Issue 认领任务，Fork 后开分支开发
3. 提交 Pull Request，PR 描述里请勾选自检项（type-check / lint / 单测 / 本地验证）
4. 参与代码评审：任何人都可以评论、提出修改建议

**代码约定**：`packages/core` 是跨端（Web / iOS / Android）的**单一事实源**，任何数值或算法改动必须同步 iOS 镜像实现，并同步更新 `packages/core/spec/golden-vectors.json`（跨端黄金向量），由 `GoldenVectorTests.swift` 与 `goldenVectors.test.ts` 同时断言——漏改一端即视为静默失配。

我们不设任何门槛，也不要求任何赞助。🌱
