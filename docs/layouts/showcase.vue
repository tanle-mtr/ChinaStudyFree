<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const rootEl = ref<HTMLElement | null>(null)
let cleanup: (() => void) | null = null
let disposed = false

onMounted(async () => {
  const mod = await import('../setup/showcase-engine.js')
  if (disposed || !rootEl.value || !rootEl.value.isConnected) return
  cleanup = mod.mountShowcaseEngine(rootEl.value, {
    navigate: (to: string) => { router.push(to) },
  })
})

onBeforeUnmount(() => {
  disposed = true
  if (cleanup) {
    cleanup()
    cleanup = null
  }
})
</script>

<template>
  <div ref="rootEl" class="csf-showcase">
<svg class="svg-defs" aria-hidden="true" focusable="false">
  <defs>
    <!-- 与文档站 docs/public/favicon.svg 完全一致的官方 Logo -->
    <symbol id="csf-logo" viewBox="0 0 48 48">
      <rect width="48" height="48" rx="10" fill="#1890ff"/>
      <path d="M9 13.5c4.6-1.6 8.9-1.4 13.2.9v22c-4.3-2.3-8.6-2.5-13.2-.9z" fill="#fff" opacity=".95"/>
      <path d="M39 13.5c-4.6-1.6-8.9-1.4-13.2.9v22c4.3-2.3 8.6-2.5 13.2-.9z" fill="#fff" opacity=".75"/>
      <path d="M24 15.5v21" stroke="#1890ff" stroke-width="1.6"/>
      <path d="m24 9 1.6 3.4 3.7.5-2.7 2.6.7 3.7L24 17.2l-3.3 2 .7-3.7-2.7-2.6 3.7-.5z" fill="#ffd666"/>
    </symbol>
  </defs>
</svg>

<a class="sr-only" href="#main-content">跳到主要内容</a>

<!-- 5. 固定毛玻璃导航 + 文档站下拉 + 搜索 -->
<header class="site-header" id="site-header">
  <div class="nav-inner">
    <a class="brand" href="#hero" aria-label="ChinaStudyFree 产品演示首页">
      <svg class="docs-logo" aria-hidden="true"><use href="#csf-logo"/></svg>
      <span>聪聪学堂</span>
      <span class="brand-sub">ChinaStudyFree · 文档同步版</span>
    </a>

    <nav aria-label="主导航">
      <ul class="nav-links">
        <li><a class="nav-link active" href="#hero" data-nav-link="hero">概览</a></li>
        <li><a class="nav-link" href="#learning-loop" data-nav-link="learning-loop">学习闭环</a></li>
        <li><a class="nav-link" href="#gamification" data-nav-link="gamification">游戏化</a></li>
        <li><a class="nav-link" href="#offline-audio" data-nav-link="offline-audio">离线语音</a></li>
        <li><a class="nav-link" href="#cloud-class" data-nav-link="cloud-class">云端与班级</a></li>
        <li><a class="nav-link" href="#docs" data-nav-link="docs">文档导航</a></li>
      </ul>
    </nav>

    <div class="nav-actions">
      <div class="nav-drop-wrap" id="docs-drop-wrap">
        <button class="nav-drop-btn" id="docs-drop-btn" type="button" aria-expanded="false" aria-controls="docs-drop-menu">
          文档站
          <svg class="ic" style="width:11px;height:11px" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="nav-drop-menu" id="docs-drop-menu" role="menu" aria-label="文档站栏目">
          <div class="nav-drop-head">CHINASTUDY.TANLE.CC.CD · 文档直达</div>
          <a class="nav-drop-item" role="menuitem" href="/guide/">指南 <small>/guide/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/features/">功能 <small>/features/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/architecture/">架构 <small>/architecture/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/build/">构建 <small>/build/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/download/">下载 <small>/download/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/sponsor/">赞助 <small>/sponsor/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/contributing/">贡献 <small>/contributing/</small></a>
          <a class="nav-drop-item" role="menuitem" href="/guide/changelog">更新日志 <small>/guide/changelog</small></a>
          <div class="nav-drop-sep"></div>
          <a class="nav-drop-item" role="menuitem" href="/en/">English Docs <small>/en/</small></a>
        </div>
      </div>

      <button class="search-trigger open-search-btn" type="button" aria-label="搜索文档（Ctrl+K）">
        <svg class="ic" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <span class="st-txt">搜索文档</span>
        <span class="kbd">Ctrl K</span>
      </button>

      <button class="icon-btn" id="motion-toggle" type="button" aria-pressed="false" title="切换为减少动态模式（立即展开全部内容）" aria-label="切换为减少动态模式（立即展开全部内容）">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>
      </button>
      <a class="icon-btn nav-star" href="https://github.com/tanle-mtr/ChinaStudyFree" target="_blank" rel="noopener noreferrer" title="GitHub · tanle-mtr/ChinaStudyFree" aria-label="打开 GitHub 仓库">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.36 1.09 2.93.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.57 9.57 0 0 1 12 6.8c.85 0 1.71.12 2.51.35 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>
      </a>
      <a class="btn btn-docs btn-sm" href="/download/">下载安装包</a>
      <button class="icon-btn menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-panel" aria-label="打开导航菜单">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>

  <div class="mobile-panel" id="mobile-panel">
    <a href="#hero" data-nav-link="hero">概览</a>
    <a href="#learning-loop" data-nav-link="learning-loop">学习闭环 · 先教学后答题</a>
    <a href="#gamification" data-nav-link="gamification">游戏化激励 · 确定性经济</a>
    <a href="#offline-audio" data-nav-link="offline-audio">离线语音包 · 断网可听</a>
    <a href="#cloud-class" data-nav-link="cloud-class">云端同步与班级报告</a>
    <a href="#docs" data-nav-link="docs">文档导航 · 全部章节</a>
    <div class="mp-doc-grid">
      <a href="/guide/">指南</a>
      <a href="/features/">功能</a>
      <a href="/architecture/">架构</a>
      <a href="/build/">构建</a>
      <a href="/download/">下载</a>
      <a href="/sponsor/">赞助</a>
      <a href="/contributing/">贡献</a>
      <a href="/guide/changelog">日志</a>
    </div>
    <a href="/">打开 Vercel 文档站 ↗</a>
    <a class="mobile-cta" href="/download/">下载安装包</a>
  </div>
  <div class="nav-progress" aria-hidden="true"></div>
</header>

<div class="section-rail" aria-label="章节快速定位">
  <button class="rail-dot active" type="button" data-target="#hero" aria-label="概览"><span>概览 · Hero</span></button>
  <button class="rail-dot" type="button" data-target="#learning-loop" aria-label="学习闭环"><span>01 学习闭环</span></button>
  <button class="rail-dot" type="button" data-target="#gamification" aria-label="游戏化"><span>02 游戏化激励</span></button>
  <button class="rail-dot" type="button" data-target="#offline-audio" aria-label="离线语音"><span>03 离线语音</span></button>
  <button class="rail-dot" type="button" data-target="#cloud-class" aria-label="云端与班级"><span>04 云端与班级</span></button>
  <button class="rail-dot" type="button" data-target="#docs" aria-label="文档导航"><span>05 文档导航</span></button>
</div>

<main id="main-content">
  <!-- 1. Hero：文档站主标题 + 真实学习界面模型 -->
  <section class="hero" id="hero" data-nav="hero">
    <div class="hero-aurora" aria-hidden="true"></div>
    <div class="wrap hero-inner">
      <a class="hero-pill reveal" href="/">
        <span class="pulse-dot" aria-hidden="true"></span>
        <span>已与 Vercel 文档站同步</span>
        <span class="pill-sep" aria-hidden="true"></span>
        <span class="pill-mono">china-study-docs · main</span>
        <svg class="ic" style="width:12px;height:12px" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>
      </a>

      <h1 class="hero-title reveal" style="--d:.08s">
        <span class="title-en">ChinaStudyFree</span>
        <span class="title-cn">四端统一的免费 AI 学习平台</span>
      </h1>

      <p class="hero-sub reveal" style="--d:.16s">
        <strong>Web / Windows / 安卓 / iOS</strong> · 小学到大学 · 离线可用 · 完全公益（MIT 开源）<br class="br-desktop">
        <span class="muted">先教学后答题 · 错题本 SRS · 游戏化激励 · 491 段离线语音 · GitHub 云同步 —— 以下功能与<span class="nw">《聪聪学堂 文档》</span>逐章对应</span>
      </p>

      <div class="hero-ctas reveal" style="--d:.24s">
        <a class="btn btn-docs btn-lg" href="/guide/getting-started">
          快速开始
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </a>
        <a class="btn btn-ghost btn-lg" href="/">
          阅读文档首页
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg>
        </a>
        <a class="btn btn-ghost btn-lg" href="/download/">下载安装包</a>
        <a class="btn btn-ghost btn-lg" href="https://github.com/tanle-mtr/ChinaStudyFree" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>

      <button class="hero-search open-search-btn reveal" style="--d:.28s" type="button" aria-label="打开文档搜索">
        <span class="hero-search-l">
          <svg class="ic" style="width:14px;height:14px;color:#69c0ff" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <span>搜索文档：试试「乐观锁」「SRS」「黄金向量」「1.7 MB」…</span>
        </span>
        <span class="kbd">Ctrl K</span>
      </button>

      <div class="hero-stage reveal" id="hero-stage" style="--d:.32s">
        <div class="hero-mockup" id="hero-mockup">
          <div class="win-bar">
            <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
            <div class="win-addr">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg>
              localhost:3000 · 互动课程
            </div>
            <div class="win-status">● 100% 离线可用</div>
          </div>

          <div class="app-grid">
            <aside class="app-side" aria-label="聪聪学堂界面侧栏预览">
              <div class="side-head">
                <svg class="docs-logo" style="width:20px;height:20px" aria-hidden="true"><use href="#csf-logo"/></svg>
                聪聪学堂
              </div>
              <div class="side-label">学习</div>
              <div class="side-item hide-m">学习首页</div>
              <div class="side-item on">互动课程<span class="side-count">3,412</span></div>
              <div class="side-item hide-m">错题本<span class="side-count">SRS</span></div>
              <div class="side-item hide-m">每日任务<span class="side-count">2/3</span></div>
              <div class="side-item hide-m">云端同步 · 班级</div>
              <div class="side-label">学段（只选一次）</div>
              <div class="stage-chips" aria-hidden="true">
                <span class="stage-chip on">小学</span><span class="stage-chip">初中</span><span class="stage-chip">高中</span><span class="stage-chip">大学</span>
              </div>
              <div class="side-offline">● 离线模式可用<small>进度默认仅存本机，可自愿开云同步</small></div>
            </aside>

            <div class="app-main">
              <div class="lesson-top">
                <span>六年级上册 · 数学 · 人教版</span>
                <div class="hud-rewards">
                  <span class="hud-pill gold">XP <span id="hero-hud-xp">1,280</span></span>
                  <span class="hud-pill heart">红心 5/5</span>
                  <span class="hud-pill">宝石 360</span>
                </div>
              </div>

              <div class="kc-steps" id="hero-kc-steps" aria-hidden="true">
                <span class="kc-step on">1 这是什么</span>
                <span class="kc-step">2 记住这个</span>
                <span class="kc-step">3 容易错</span>
                <span class="kc-step">4 小妙招</span>
              </div>

              <div class="kcard hero-kcard">
                <div class="app-switch-fade" id="hero-kcard-inner">
                  <div class="kc-head">
                    <span class="kc-icon"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg></span>
                    <div><div class="kc-kicker">教学卡 1 / 4 · 这是什么</div><div class="kc-title-sm">一句话讲清本节核心概念</div></div>
                  </div>
                  <p class="kc-desc">分数除法就是问：「一个数里面，包含几个另一个分数？」先看图理解，再做题。</p>
                  <div class="kc-visual">半张纸（½）里能装下几张四分之一（¼）大小的纸片？</div>
                </div>
              </div>

              <div class="lesson-action-row">
                <span class="lock-hint" id="hero-lock-hint">翻完 4 张教学卡解锁练习（0 / 4）</span>
                <button class="btn btn-docs btn-sm" type="button" id="hero-next-card">下一张教学卡</button>
              </div>

              <div class="hero-quiz quiz-card" id="hero-quiz" hidden>
                <div class="quiz-head"><span>练习解锁 · 选择题</span><span class="mini-badge green">答错立即解析</span></div>
                <div class="quiz-q">¾ ÷ ¼ = ？</div>
                <div class="hero-q-opts" role="group" aria-label="Hero 随堂练习">
                  <button class="quiz-opt" type="button" data-hero-ans="0">2 份</button>
                  <button class="quiz-opt" type="button" data-hero-ans="1">3 份</button>
                  <button class="quiz-opt" type="button" data-hero-ans="0">4 份</button>
                </div>
                <div class="quiz-fb" id="hero-quiz-fb" aria-live="polite">作答后立即给解析，并同步到本机进度</div>
              </div>
            </div>

            <div class="app-ai">
              <div class="ai-head"><span>今日成长</span><span class="mini-badge gold-mini" style="color:#ffe08a">黄金联赛 · 第 3</span></div>
              <div class="quest-item">
                <div class="quest-top"><span>任务 1 · 获得 XP</span><span>40 / 50</span></div>
                <div class="q-bar"><i style="width:80%"></i></div>
              </div>
              <div class="quest-item done">
                <div class="quest-top"><span>任务 2 · 完成课程</span><span>✓ 1/1</span></div>
                <div class="q-bar"><i style="width:100%"></i></div>
              </div>
              <div class="quest-item">
                <div class="quest-top"><span>任务 3 · 复习错题</span><span>3 / 5</span></div>
                <div class="q-bar"><i style="width:60%"></i></div>
              </div>
              <div class="streak-mini">
                连续学习 <b>12 天</b> · 护盾 1/2
                <small>断签时护盾自动消耗保住连胜；周一未满自动补 1 个（200 宝石 / 上限 2）</small>
              </div>
              <div class="ai-endpoint">红心恢复：每 300 秒（5 分钟）+1</div>
              <a class="ai-ask" href="#learning-loop">看看完整学习闭环<svg class="ic" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
            </div>
          </div>
        </div>

        <div class="float-layer">
          <div class="float-anchor fa-sync">
            <div class="float-ui">
              <div class="f-head">
                <div class="f-head-l"><span class="f-icon"><svg class="ic" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 19H6a4 4 0 0 1-.5-7.97A6 6 0 0 1 17 9.5a4.5 4.5 0 0 1 .5 9.5z"/></svg></span>云端同步 · 可选开启</div>
                <span class="mini-badge green">已保存</span>
              </div>
              <div class="gv-list-mini">
                <div class="gv-mini"><b>GitHub</b><span>默认主路径</span></div>
                <div class="gv-mini"><b>同步码</b><span>备用折叠</span></div>
                <div class="gv-mini"><b>2 秒</b><span>防抖上传</span></div>
              </div>
              <div class="f-foot mt8">乐观锁 updatedAt · 409 防旧档覆盖新档</div>
            </div>
          </div>

          <div class="float-anchor fa-offline">
            <div class="float-ui">
              <div class="f-head">
                <div class="f-head-l">
                  <span class="f-icon green"><svg class="ic" style="width:13px;height:13px" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg></span>
                  离线语音包已安装
                </div>
                <span class="mini-badge green">断网可听</span>
              </div>
              <div class="offline-nums">
                <div class="offline-num"><b>491</b><span>段精选音频</span></div>
                <div class="offline-num"><b>5.1MB</b><span>压缩包体积</span></div>
                <div class="offline-num"><b>0 网</b><span>本机缓存</span></div>
              </div>
              <div class="f-foot">存进 SW Cache Storage /audio/ 或私有目录</div>
            </div>
          </div>

          <div class="float-anchor fa-ci">
            <div class="float-ui">
              <div class="f-head"><span>跨端一致性守护</span><span class="pass-pill">GOLDEN</span></div>
              <div class="ci-lines">
                <span class="cmd">golden-vectors.json · v1</span>
                <span class="ok">✓ 9 个核心模块共享测试向量</span>
                <span class="ok">✓ TS 与 Swift 双端断言通过</span>
              </div>
              <div class="f-foot">economy · league · srs · grade …</div>
            </div>
          </div>
        </div>
      </div>

      <div class="platform-strip reveal">
        <div class="p-stat">
          <div class="p-top">4 端<small>ONE SOURCE</small></div>
          <div class="p-label">四端统一</div>
          <div class="p-sub">Next.js 静态导出 · Tauri · 纯原生安卓 / Capacitor</div>
        </div>
        <div class="p-stat">
          <div class="p-top">4 学段<small>K — UNI</small></div>
          <div class="p-label">全学段覆盖 · 12 学科</div>
          <div class="p-sub">小学 1-6 / 初中 7-9 / 高中 10-12 / 大学按学科</div>
        </div>
        <div class="p-stat">
          <div class="p-top">148 本<small>MULTI-EDITION</small></div>
          <div class="p-label">3,412 节小课 · 13,450 道题</div>
          <div class="p-sub">人教 / 沪教 / 北师大 / 苏教 / 外研 / 译林等版本</div>
        </div>
        <div class="p-stat">
          <div class="p-top">100%<small>OFFLINE</small></div>
          <div class="p-label">离线优先 · 完全免费</div>
          <div class="p-sub">无会员 · 无广告 · 无内购 · MIT 开源</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. 功能展示区 ①：先教学后答题 + SRS 错题本（真实教学理念） -->
  <section class="feature-sec" id="learning-loop" data-nav="learning-loop">
    <div class="wrap feat-grid">
      <div class="feat-copy">
        <div class="kicker reveal">
          <span class="kicker-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg></span>
          01 / Teaching Loop · 教学理念
        </div>
        <h2 class="feat-title reveal" style="--d:.06s">先翻四张教学卡，<br><span class="grad-word">再解第一道题。</span></h2>
        <p class="feat-desc reveal" style="--d:.12s">
          每一节小课都不是一上来就刷题：先看完「这是什么、记住这个、容易错、小妙招」四张教学卡，翻完才进入练习。Web 与安卓共用同一份 <span class="mono">knowledge</span> 数据，覆盖率 <strong>100%（3,412 / 3,412 课）</strong>。
        </p>
        <ul class="benefit-list reveal" style="--d:.18s">
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg></span>
            <div>多种题型，答错立即给解析<small>选择、判断、填空、计算题；连续答对积累连击与正反馈，答错自动进入错题本。</small></div>
          </li>
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
            <div>错题本 + SRS 遗忘曲线复习<small>答对提升熟练度层级、拉长间隔；答错回退。状态字段 box、correctCount、nextReviewDate、graduated。</small></div>
          </li>
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg></span>
            <div>AI 讲解只是可选助手，不喧宾夺主<small>由孩子主动触发，默认 Kilo / OpenCode 免费网关（可自定义地址与模型）；不触发就不发送任何题目内容。</small></div>
          </li>
        </ul>
        <div class="doc-link-row reveal" style="--d:.24s">
          <a class="doc-link-btn" href="/features/teaching-philosophy">教学设计与学习闭环 ↗</a>
          <a class="doc-link-ghost" href="/features/">功能总览（含 AI 说明）↗</a>
        </div>
      </div>

      <div class="feat-visual reveal" style="--d:.12s">
        <div class="stage-card" id="loop-shell">
          <div class="sc-bar">
            <div class="sc-bar-l">
              <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
              <span class="sc-title">LessonPlayer · 先教学后答题（滚动自动翻卡）</span>
            </div>
            <div class="stage-head-links">
              <button class="replay-btn" type="button" id="loop-replay">
                <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
                重播
              </button>
              <a class="doc-badge-tag" href="/features/teaching-philosophy">文档 ↗</a>
            </div>
          </div>

          <div class="loop-steps-bar" id="loop-tabs" role="group" aria-label="切换教学卡">
            <button class="k-tab on" type="button" data-kstep="0"><span class="k-tab-num">1</span>这是什么</button>
            <button class="k-tab" type="button" data-kstep="1"><span class="k-tab-num">2</span>记住这个</button>
            <button class="k-tab" type="button" data-kstep="2"><span class="k-tab-num">3</span>容易错</button>
            <button class="k-tab" type="button" data-kstep="3"><span class="k-tab-num">4</span>小妙招</button>
          </div>

          <div class="loop-card-body">
            <div class="app-switch-fade" id="loop-card-inner">
              <span class="lc-badge">教学卡 1 / 4 · 核心概念</span>
              <h3 class="lc-title">分数除法到底在算什么？</h3>
              <p class="lc-desc">除以一个分数，就是问「被除数里包含多少个这样的分数单位」。先把这句话听懂，再碰算式。</p>
            </div>
          </div>

          <div class="loop-foot">
            <span class="lock-hint" id="loop-lock-hint">练习未解锁 · 还需翻 4 张教学卡</span>
            <button class="btn btn-docs btn-sm" type="button" id="loop-action-btn">下一张教学卡</button>
          </div>

          <div class="loop-practice" id="loop-practice" hidden>
            <div class="lp-head"><span>解锁练习 · 随堂检验</span><span class="mini-badge">答错自动加入错题本</span></div>
            <div class="lp-q">¾ ÷ ¼ = ？</div>
            <div class="lp-opts" role="group" aria-label="学习闭环练习选项">
              <button class="quiz-opt lp-opt" type="button" data-ok="0">2 份</button>
              <button class="quiz-opt lp-opt" type="button" data-ok="1">3 份</button>
              <button class="quiz-opt lp-opt" type="button" data-ok="0">4 份</button>
            </div>
            <div class="lp-fb" id="loop-fb" aria-live="polite">凭刚才四张卡里的规律，选出答案。</div>
          </div>

          <div class="srs-panel">
            <div class="srs-head">
              <b>错题本 · SRS 间隔重复模拟器</b>
              <span>srsReview 黄金向量规则</span>
            </div>
            <div class="srs-flow" id="srs-flow">
              <div class="srs-box on" data-sbox="1"><b>Box 1</b><small>答对 → 间隔 1 天</small></div>
              <div class="srs-box" data-sbox="2"><b>Box 2</b><small>答对 → 间隔 3 天</small></div>
              <div class="srs-box" data-sbox="3"><b>Box 3</b><small>答对 → 间隔 7 天</small></div>
              <div class="srs-box" data-sbox="grad"><b>毕业</b><small>box≥3 且累计答对≥2</small></div>
            </div>
            <div class="srs-ctrl">
              <div class="doc-link-row" style="gap:6px">
                <button class="mini-btn green" type="button" id="srs-right">复习答对</button>
                <button class="mini-btn" type="button" id="srs-wrong">复习答错</button>
              </div>
              <span class="srs-status" id="srs-status" aria-live="polite">box = 1 · correctCount = 0</span>
            </div>
            <div class="srs-note">规则与仓库 spec/golden-vectors.json 的 srsReview / srsGraduation 一致：1→2 间隔 1 天、2→3 间隔 3 天、3 保持 3 间隔 7 天；答错退回 box 1（间隔 0，当天重练）。</div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. 功能展示区 ②：游戏化激励 + 模块 3 代码打字机（真实 economy.ts） -->
  <section class="feature-sec" id="gamification" data-nav="gamification">
    <div class="wrap">
      <div class="intro-split">
        <div>
          <div class="kicker reveal">
            <span class="kicker-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></span>
            02 / Gamification · 游戏化系统
          </div>
          <h2 class="feat-title mb0 reveal" style="--d:.06s">游戏化不是装饰，<br><span class="grad-word">是确定性经济算法。</span></h2>
        </div>
        <div class="reveal" style="--d:.12s">
          <p class="feat-desc">
            所有数值集中在 <span class="mono">packages/core/src/economy.ts</span> 这一份单一事实源：经验、红心、宝石、连胜护盾、每日任务、联赛、宝箱都有固定规则。iOS 用 Swift 逐字镜像，两端跑同一份 <span class="mono">golden-vectors.json</span> 断言，绝不出现「同一份存档算出不同连胜」。
          </p>
          <div class="doc-link-row">
            <a class="doc-link-btn" href="/features/gamification">游戏化系统详解 ↗</a>
            <a class="doc-link-ghost" href="/contributing/golden-vector-tests">黄金向量测试 ↗</a>
          </div>
        </div>
      </div>

      <div class="gami-grid reveal">
        <!-- 试算器 -->
        <div class="g-card">
          <div class="g-card-h"><b>XP 与宝石收益试算</b><span>xpForLesson</span></div>
          <div>
            <div class="range-row"><label for="calc-correct">首答答对题数（本课 10 题）</label><b id="calc-correct-val">10</b></div>
            <input type="range" id="calc-correct" min="0" max="10" value="10" step="1">
          </div>
          <div class="switch-wrap" id="calc-switches" role="group" aria-label="收益计算条件">
            <button class="switch-pill on" type="button" data-cflag="perfect" aria-pressed="true">零失误 +5</button>
            <button class="switch-pill on" type="button" data-cflag="firstPerfect" aria-pressed="true">历史首次三星</button>
            <button class="switch-pill" type="button" data-cflag="isWeekend" aria-pressed="false">周末 ×2</button>
            <button class="switch-pill" type="button" data-cflag="isExam" aria-pressed="false">单元挑战 ×2</button>
            <button class="switch-pill" type="button" data-cflag="crossedDailyGoal" aria-pressed="false">跨每日目标 +20 宝石</button>
          </div>
          <div class="calc-out">
            <div class="co-cell"><small>获得 XP</small><div class="co-big blue" id="calc-xp">110</div></div>
            <div class="co-cell"><small>星级（按首答正确率）</small><div class="stars-row" id="calc-stars" aria-label="3 星">
              <svg viewBox="0 0 24 24" class="on"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>
              <svg viewBox="0 0 24 24" class="on"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>
              <svg viewBox="0 0 24 24" class="on"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>
            </div></div>
            <div class="co-cell"><small>宝石 drip</small><div class="co-big gold" id="calc-gems">28</div></div>
          </div>
          <div class="calc-break" id="calc-break">XP：10×10 + 5 + 5 = 110 · 宝石：3 + 10(三星替代二星) + 15 = 28</div>
          <div class="gv-test">
            <button class="mini-btn blue" type="button" id="run-gv-btn">运行黄金向量自检</button>
            <span class="gv-badge" id="gv-badge">待运行</span>
          </div>
        </div>

        <!-- 红心护盾连胜 -->
        <div class="g-card">
          <div class="g-card-h"><b>红心 · 护盾 · 连胜推进</b><span>advanceStreak</span></div>
          <div class="hearts-line" id="hearts-line" aria-label="当前红心">
            <svg class="heart-ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg>
            <svg class="heart-ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg>
            <svg class="heart-ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg>
            <svg class="heart-ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg>
            <svg class="heart-ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg>
            <span class="lh-count" id="hearts-count">5 / 5</span>
          </div>
          <div class="switch-wrap" role="group" aria-label="红心操作">
            <button class="mini-btn" type="button" id="heart-lose">答错 −1 红心</button>
            <button class="mini-btn green" type="button" id="heart-review">一轮复习对 5 题返心</button>
          </div>
          <div class="sim-stats">
            <div class="sim-stat"><small>当前连胜天数</small><b id="streak-val">5</b></div>
            <div class="sim-stat"><small>护盾持有（上限 2）</small><b id="freeze-val">1 / 2</b></div>
          </div>
          <div class="switch-wrap" id="streak-btns" role="group" aria-label="连胜推进场景">
            <button class="mini-btn blue" type="button" data-scase="normal">连续学习(gap=1)</button>
            <button class="mini-btn" type="button" data-scase="monday">周一补给(gap=1)</button>
            <button class="mini-btn" type="button" data-scase="gap2">隔 1 天没来(gap=2)</button>
            <button class="mini-btn" type="button" data-scase="rewind">时钟回拨(gap=−1)</button>
          </div>
          <div class="sim-log" id="streak-log" aria-live="polite">提示：答错扣 1 颗心（5 分钟回 1 颗）；缺勤时护盾不足则连胜归 1，护盾保留。</div>
        </div>

        <!-- 联赛确定性 -->
        <div class="g-card">
          <div class="g-card-h"><b>每周联赛 · 16 人一组</b><span>league.ts</span></div>
          <div class="tier-badges" aria-label="联赛六个段位">
            <span class="tier-b">青铜</span><span class="tier-b">白银</span><span class="tier-b gold-on">黄金</span>
            <span class="tier-b">铂金</span><span class="tier-b">钻石</span><span class="tier-b">大师</span>
          </div>
          <div class="lg-note">取自 golden-vectors.json 的 league 真实基准（weekKey 2026-08-24 · tier "gold" · salt "golden-salt"）：</div>
          <div class="gv-list-mini" style="grid-template-columns:1fr 1fr 1fr">
            <div class="gv-mini"><b>考拉抱抱</b><span>周三 153</span></div>
            <div class="gv-mini"><b>兔子朵朵</b><span>周三 95</span></div>
            <div class="gv-mini"><b>雪人白白</b><span>周三 51</span></div>
          </div>
          <div class="lg-list">
            <div class="lg-row"><span>考拉抱抱</span><div class="lg-bar"><i style="width:100%"></i></div><span class="lg-val">556 XP</span></div>
            <div class="lg-row"><span>雪人白白</span><div class="lg-bar"><i style="width:63.1%"></i></div><span class="lg-val">351 XP</span></div>
            <div class="lg-row"><span>兔子朵朵</span><div class="lg-bar"><i style="width:40.1%"></i></div><span class="lg-val">223 XP</span></div>
          </div>
          <div class="lg-note">上条为周日 23:59 累计 XP（expXpSundayNight）；小组含自己 + 15 个 bot，names 名单顺序与去重均由 salt 固定。</div>
          <div class="doc-link-row mt8">
            <a class="doc-link-ghost" href="/features/gamification">查看完整数值表 ↗</a>
          </div>
        </div>
      </div>

      <!-- 模块 3：代码块打字机 + 行内标注（真实仓库源码与黄金向量） -->
      <div class="stage-card code-shell gami-code reveal" id="code-shell">
        <div class="code-toolbar">
          <div class="file-tabs" id="file-tabs" role="group" aria-label="选择源码片段">
            <button class="file-tab active" type="button" data-file="xp" aria-pressed="true"><span class="ts-tag">TS</span>economy.ts · xpForLesson</button>
            <button class="file-tab" type="button" data-file="gems" aria-pressed="false"><span class="ts-tag">TS</span>economy.ts · lessonGemDrip</button>
            <button class="file-tab" type="button" data-file="vectors" aria-pressed="false"><span class="ts-tag">{ }</span>golden-vectors.json</button>
          </div>
          <div class="code-ctrls">
            <span class="type-status" id="type-status" aria-live="polite">待进入视口</span>
            <button class="replay-btn" type="button" id="speed-btn">1× 速度</button>
            <button class="replay-btn" type="button" id="code-replay">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              重播
            </button>
          </div>
        </div>
        <div class="type-progress" aria-hidden="true"><i id="type-progress-fill"></i></div>

        <div class="code-layout">
          <div class="code-pane" id="code-pane" tabindex="0" aria-label="真实源码打字机与行内标注">
            <pre class="sr-only" id="sr-code"></pre>
            <div id="code-lines" aria-hidden="true"></div>
          </div>

          <aside class="code-inspector" aria-label="代码说明与黄金向量断言">
            <div>
              <div class="insp-title">源码与向量验证</div>
              <div class="insp-stats">
                <div class="insp-stat"><b class="green">0</b><span>跨端数值漂移</span></div>
                <div class="insp-stat"><b id="stat-notes">0</b><span>行内注解</span></div>
                <div class="insp-stat"><b class="green" id="stat-tests">24/24</b><span>向量可断言</span></div>
                <div class="insp-stat"><b id="stat-lines">0</b><span>已扫描行</span></div>
              </div>
            </div>
            <div class="insp-sec-insp">
              <div class="insp-title">行内说明导航</div>
              <div class="note-jump-list" id="note-jump-list"></div>
            </div>
            <div class="insp-sec-insp">
              <div class="insp-title">跨端一致性铁律</div>
              <div class="gate-list" id="gate-list">
                <div class="gate-item"><span class="g-check"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m2.5 6 2.3 2.3L9.5 3.5"/></svg></span><span>economy.ts 唯一事实源</span></div>
                <div class="gate-item"><span class="g-check"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m2.5 6 2.3 2.3L9.5 3.5"/></svg></span><span>Swift 常量与取模偏移同构</span></div>
                <div class="gate-item"><span class="g-check"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m2.5 6 2.3 2.3L9.5 3.5"/></svg></span><span>TS 端 goldenVectors.test 通过</span></div>
                <div class="gate-item"><span class="g-check"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m2.5 6 2.3 2.3L9.5 3.5"/></svg></span><span>Swift 测试断言全部向量组</span></div>
              </div>
            </div>
          </aside>
        </div>

        <div class="review-footer">
          <span id="pr-label">packages/core/src/economy.ts · 仓库真实源码节选</span>
          <div class="doc-link-row" style="gap:8px">
            <a class="doc-link-ghost" style="padding:4px 8px;font-size:11px" href="https://github.com/tanle-mtr/ChinaStudyFree/blob/main/packages/core/src/economy.ts" target="_blank" rel="noopener noreferrer">GitHub 源文件 ↗</a>
            <a class="doc-link-ghost" style="padding:4px 8px;font-size:11px" href="/contributing/golden-vector-tests">黄金向量规约 ↗</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. 功能展示区 ③：离线语音包与缓存边界（真实 offline-audio / performance 文档） -->
  <section class="feature-sec" id="offline-audio" data-nav="offline-audio">
    <div class="wrap feat-grid flip">
      <div class="feat-visual reveal">
        <div class="stage-card" id="of-shell">
          <div class="sc-bar">
            <div class="sc-bar-l">
              <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
              <span class="sc-title">Offline TTS · ChinaStudyFree-Offline-TTS.zip</span>
            </div>
            <div class="stage-head-links">
              <button class="replay-btn" type="button" id="of-replay">
                <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
                重装
              </button>
              <a class="doc-badge-tag" href="/features/offline-audio">文档 ↗</a>
            </div>
          </div>

          <div class="of-subbar">
            <div class="seg-tabs" id="of-mode-tabs" role="group" aria-label="安装方式">
              <button class="seg-btn active" type="button" data-omode="online" aria-pressed="true">在线安装 · 并发测速</button>
              <button class="seg-btn" type="button" data-omode="local" aria-pressed="false">本地 zip 安装</button>
            </div>
            <div class="seg-tabs" id="of-plat-tabs" role="group" aria-label="设备端">
              <button class="seg-btn active" type="button" data-oplat="web" aria-pressed="true">Web / 桌面</button>
              <button class="seg-btn" type="button" data-oplat="android" aria-pressed="false">安卓原生</button>
            </div>
          </div>

          <div class="of-body">
            <div class="src-panel">
              <div class="src-title"><span id="of-src-title">查询最新 Release 资产直链 · 原站与镜像并发测速</span><span>选最快且可跨域读取</span></div>
              <div id="of-src-list">
                <div class="src-row" data-src="0"><span>GitHub 原站</span><div class="src-meter"><i></i></div><span class="src-ms">待测速</span></div>
                <div class="src-row" data-src="1"><span>加速镜像 1</span><div class="src-meter"><i></i></div><span class="src-ms">待测速</span></div>
                <div class="src-row" data-src="2"><span>加速镜像 2</span><div class="src-meter"><i></i></div><span class="src-ms">待测速</span></div>
              </div>
            </div>

            <div class="batch-box">
              <div class="batch-top">
                <div class="batch-num"><b id="of-count">0</b> / 491<span>段音频已写入</span></div>
                <div class="batch-pct" id="of-pct">0%</div>
              </div>
              <div class="of-track"><i id="of-bar"></i></div>
              <div class="batch-meta">
                <span id="of-batch-meta">等待开始 · 每 16 条一批，批次之间让出主线程</span>
                <span class="fps-tag" id="of-fps">主线程流畅 · 不卡界面</span>
              </div>
              <div class="lg-note mt8"><span id="of-cache-path">缓存位置：Service Worker Cache Storage（/audio/ 路径）</span> · <span id="of-entry-path">入口：我的 → 离线语音包</span></div>
            </div>

            <div class="tts-card tts-off-card" id="of-tts-card">
              <div class="tts-off-row">
                <div>
                  <div class="tts-off-title" id="of-tts-title">语音包状态：准备安装</div>
                  <div class="tts-off-sub" id="of-tts-sub">预生成音频优先 · 只用项目自己的声音，不依赖系统语音</div>
                </div>
                <div class="doc-link-row" style="gap:6px">
                  <button class="mini-btn blue" type="button" id="of-play-btn">试听波形</button>
                  <button class="net-pill" type="button" id="net-toggle" aria-pressed="false">在线 · 点击模拟断网</button>
                </div>
              </div>
              <div class="eq" aria-hidden="true">
                <i style="--h:40%;--ed:0s"></i><i style="--h:80%;--ed:-.2s"></i><i style="--h:55%;--ed:-.4s"></i><i style="--h:95%;--ed:-.1s"></i>
                <i style="--h:66%;--ed:-.5s"></i><i style="--h:44%;--ed:-.3s"></i><i style="--h:88%;--ed:-.7s"></i><i style="--h:60%;--ed:-.15s"></i>
                <i style="--h:96%;--ed:-.55s"></i><i style="--h:50%;--ed:-.8s"></i><i style="--h:75%;--ed:-.25s"></i><i style="--h:38%;--ed:-.65s"></i>
                <i style="--h:82%;--ed:-.35s"></i><i style="--h:58%;--ed:-.9s"></i>
              </div>
            </div>

            <div class="storage-compare">
              <div class="bucket">
                <div class="bucket-h">
                  <span>可再生缓存（可清理）</span>
                  <button class="mini-btn" type="button" id="of-clean-btn">清理缓存</button>
                </div>
                <div class="cache-chips" id="of-cache-chips">
                  <div class="cache-chip"><span>离线语音包</span><span data-chsize>5.1 MB</span></div>
                  <div class="cache-chip"><span>教材 / 课程缓存</span><span data-chsize>随用随取</span></div>
                  <div class="cache-chip"><span>AI 问答缓存</span><span data-chsize>本地生成</span></div>
                  <div class="cache-chip"><span>其它过期缓存</span><span data-chsize>可再生</span></div>
                </div>
                <div class="keep-foot" id="of-clean-note">清理缓存会同时移除离线语音，下次打开 App 状态自愈为「未安装」。</div>
              </div>
              <div class="bucket keep">
                <div class="bucket-h"><span>学习资产（始终保留）</span><span style="color:#8ee6b6;font-size:11px">已加锁</span></div>
                <div class="keep-item">学习进度（csf-progress-v1）</div>
                <div class="keep-item">宝石、护盾与装扮</div>
                <div class="keep-item">连胜天数与联赛记录</div>
                <div class="keep-item">错题本与 SRS 进度</div>
                <div class="keep-foot">清缓存绝不误删这些资产；只有主动点「重置进度」才会清除学习数据。</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="feat-copy">
        <div class="kicker reveal">
          <span class="kicker-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg></span>
          03 / Offline Audio & Storage · 离线语音
        </div>
        <h2 class="feat-title reveal" style="--d:.06s">把声音存进本机，<br><span class="grad-word">断网也能开口读。</span></h2>
        <p class="feat-desc reveal" style="--d:.12s">
          预生成精选音频共 <strong>491 段、压缩包约 5.1 MB</strong>（<span class="mono">ChinaStudyFree-Offline-TTS.zip</span>）。第一次在线加载后装进本机，之后断网也能听发音；教材、题目、教学卡更是全部内置，学习主链路 100% 不依赖网络。
        </p>
        <ul class="benefit-list reveal" style="--d:.18s">
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></span>
            <div>在线并发测速，也支持本地 zip<small>客户端查询 GitHub 最新 Release 资产，对原站与多个镜像并发测速；CORS 或网络受限时手动下载 zip 从本地文件安装。</small></div>
          </li>
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></span>
            <div>每写入 16 条让出一次主线程<small>491 段音频逐条写入缓存，批次之间主动让出，下载与解压过程界面依然跟手（右侧演示就是这个节奏）。</small></div>
          </li>
          <li>
            <span class="b-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span>
            <div>清缓存 ≠ 清进度<small>离线语音、教材缓存、AI 缓存可分类单独清理；学习进度、宝石、连胜和错题本始终保留。</small></div>
          </li>
        </ul>
        <div class="doc-link-row reveal" style="--d:.24s">
          <a class="doc-link-btn" href="/features/offline-audio">离线语音包详解 ↗</a>
          <a class="doc-link-ghost" href="/guide/performance">性能与存储 ↗</a>
          <a class="doc-link-ghost" href="/guide/privacy">数据与隐私 ↗</a>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. 功能展示区 ④ + 模块 4：云端同步与班级报告（计数 + 图表绘制） -->
  <section class="feature-sec" id="cloud-class" data-nav="cloud-class">
    <div class="wrap">
      <div class="intro-split">
        <div>
          <div class="kicker reveal">
            <span class="kicker-ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 19H6a4 4 0 0 1-.5-7.97A6 6 0 0 1 17 9.5a4.5 4.5 0 0 1 .5 9.5z"/></svg></span>
            04 / Cloud Sync & Class · 云端与班级
          </div>
          <h2 class="feat-title mb0 reveal" style="--d:.06s">进度跟着人走，<br><span class="grad-word">报告只给群体。</span></h2>
        </div>
        <div class="reveal" style="--d:.12s">
          <p class="feat-desc">
            它们在 App 里本来就住在同一个入口：「我的 → 云端同步 · 班级报告」。默认不登录也 100% 离线可用；自愿登录 GitHub（默认主路径）或自设同步码后，进度在 Cloudflare Workers + D1 上多设备续学。老师建班只看聚合统计，不碰任何孩子的隐私。
          </p>
          <div class="doc-link-row">
            <a class="doc-link-btn" href="/features/cloud-sync">云端同步与 GitHub 登录 ↗</a>
            <a class="doc-link-btn" href="/features/class-report">班级绑定与学习报告 ↗</a>
          </div>
        </div>
      </div>

      <div class="stage-card dash-shell reveal mt16" id="cloud-shell" style="margin-top:44px">
        <div class="dash-top">
          <div class="seg-tabs" id="cloud-view-tabs" role="group" aria-label="切换云端与班级演示视图">
            <button class="seg-btn active" type="button" data-cv="class" aria-pressed="true">班级学习报告</button>
            <button class="seg-btn" type="button" data-cv="sync" aria-pressed="false">云端同步与身份（可交互）</button>
          </div>
          <div class="dash-controls">
            <span class="demo-tag">交互演示数据</span>
            <span class="sync-tag">Cloudflare Workers + D1</span>
            <button class="replay-btn" type="button" id="dash-replay">↻ 重播</button>
          </div>
        </div>

        <!-- 班级报告：对应 class-report.md 的 4 个真实指标 -->
        <div id="cview-class">
          <div class="class-subbar">
            <div class="class-code-lg">
              班级码 <b id="class-code-txt">7R5H4B</b>
              <button type="button" id="copy-class-btn">复制</button>
            </div>
            <div class="badge-row">
              <span class="mini-badge indigo">创建者徽标：老师</span>
              <span class="mini-badge">6 位字母数字 · 学生输入即可加入</span>
              <span class="muted" style="font-size:11.5px">成员开启自动同步后自动计入统计</span>
            </div>
          </div>

          <div class="kpi-grid" id="ck-grid">
            <div class="kpi">
              <div class="kpi-label"><span>已同步人数</span><svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 4.5a3 3 0 0 1 0 7"/></svg></div>
              <div class="kpi-val-row"><span class="kpi-num blue" id="ck-synced">36</span><span class="kpi-unit">/ 42 人</span></div>
              <div class="kpi-bottom"><span class="kpi-delta" id="ck-synced-pct">85.7%<small>已上传存档成员占比</small></span>
                <div class="mini-bars"><i style="--h:40%;--bd:.05s"></i><i style="--h:52%;--bd:.1s"></i><i style="--h:60%;--bd:.15s"></i><i style="--h:58%;--bd:.2s"></i><i style="--h:70%;--bd:.25s"></i><i style="--h:82%;--bd:.3s"></i><i style="--h:90%;--bd:.35s"></i></div>
              </div>
            </div>
            <div class="kpi">
              <div class="kpi-label"><span>平均经验</span><svg class="ic" viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg></div>
              <div class="kpi-val-row"><span class="kpi-num" id="ck-avgxp">1,864</span><span class="kpi-unit">XP</span></div>
              <div class="kpi-bottom"><span class="kpi-delta">+9.6%<small>已同步成员的平均 XP</small></span>
                <div class="mini-bars"><i style="--h:36%;--bd:.08s"></i><i style="--h:50%;--bd:.13s"></i><i style="--h:48%;--bd:.18s"></i><i style="--h:65%;--bd:.23s"></i><i style="--h:72%;--bd:.28s"></i><i style="--h:80%;--bd:.33s"></i><i style="--h:94%;--bd:.38s"></i></div>
              </div>
            </div>
            <div class="kpi">
              <div class="kpi-label"><span>完成课程</span><svg class="ic" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></div>
              <div class="kpi-val-row"><span class="kpi-num" id="ck-lessons">986</span><span class="kpi-unit">节</span></div>
              <div class="kpi-bottom"><span class="kpi-delta" id="ck-lessons-delta">全班累计<small>完成的课程数</small></span>
                <div class="mini-bars"><i style="--h:32%;--bd:.1s"></i><i style="--h:45%;--bd:.15s"></i><i style="--h:54%;--bd:.2s"></i><i style="--h:62%;--bd:.25s"></i><i style="--h:60%;--bd:.3s"></i><i style="--h:78%;--bd:.35s"></i><i style="--h:92%;--bd:.4s"></i></div>
              </div>
            </div>
            <div class="kpi">
              <div class="kpi-label"><span>累计星星</span><svg class="ic" viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></div>
              <div class="kpi-val-row"><span class="kpi-num gold" id="ck-stars">2,914</span><span class="kpi-unit">颗</span></div>
              <div class="kpi-bottom"><span class="kpi-delta">+7.8%<small>全班累计获得星星</small></span>
                <div class="mini-bars"><i style="--h:44%;--bd:.12s"></i><i style="--h:56%;--bd:.17s"></i><i style="--h:52%;--bd:.22s"></i><i style="--h:68%;--bd:.27s"></i><i style="--h:74%;--bd:.32s"></i><i style="--h:86%;--bd:.37s"></i><i style="--h:96%;--bd:.42s"></i></div>
              </div>
            </div>
          </div>

          <div class="dash-main">
            <div class="chart-card">
              <div class="chart-head">
                <div class="doc-link-row" style="gap:10px">
                  <span class="chart-title">每日 XP 汇总（学习趋势）</span>
                  <div class="seg-tabs" id="range-tabs" role="group" aria-label="趋势时间范围">
                    <button class="seg-btn" type="button" data-days="7" aria-pressed="false">7 天</button>
                    <button class="seg-btn active" type="button" data-days="14" aria-pressed="true">14 天</button>
                  </div>
                </div>
                <div class="legend"><span><i></i>全班每日 XP</span><span><i class="base"></i>人均参考基线</span></div>
              </div>
              <div class="chart-wrap" id="chart-wrap" tabindex="0" role="img" aria-label="每日 XP 汇总折线图，悬停或使用左右方向键查看每日数据">
                <svg class="chart-svg" id="chart-svg" viewBox="0 0 740 270">
                  <defs>
                    <linearGradient id="chart-line-grad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stop-color="#1890ff"/>
                      <stop offset="55%" stop-color="#69c0ff"/>
                      <stop offset="100%" stop-color="#7170ff"/>
                    </linearGradient>
                    <linearGradient id="chart-area-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#1890ff" stop-opacity=".32"/>
                      <stop offset="100%" stop-color="#1890ff" stop-opacity="0"/>
                    </linearGradient>
                    <clipPath id="chart-area-clip"><rect id="chart-clip-rect" x="48" y="18" width="0" height="198"/></clipPath>
                  </defs>
                  <g id="chart-grid"></g>
                  <g id="chart-bars"></g>
                  <g clip-path="url(#chart-area-clip)">
                    <path id="chart-area" fill="url(#chart-area-grad)"/>
                    <path id="chart-base-line" fill="none" stroke="#62666d" stroke-width="1.4" stroke-dasharray="4 5" opacity=".85"/>
                  </g>
                  <path id="chart-main-line" pathLength="1" fill="none" stroke="url(#chart-line-grad)" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>
                  <g id="chart-points"></g>
                  <g id="chart-head" opacity="0"><circle r="11" fill="rgba(24,144,255,.22)"/><circle r="4" fill="#fff"/></g>
                  <line id="chart-guide" x1="0" y1="20" x2="0" y2="212" stroke="rgba(255,255,255,.22)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>
                  <circle id="chart-hover-dot" r="5" fill="#0f1011" stroke="#69c0ff" stroke-width="2.5" visibility="hidden"/>
                  <g id="chart-x-labels"></g>
                  <rect id="chart-hit" x="48" y="18" width="670" height="198" fill="transparent"/>
                </svg>
                <div class="chart-tip" id="chart-tip" aria-hidden="true"></div>
              </div>
              <div class="chart-foot">
                <span id="chart-summary">每日 XP 汇总 · 悬停查看每日数值</span>
                <button type="button" id="chart-replay">↻ 重绘趋势图</button>
              </div>
            </div>

            <aside class="privacy-card" aria-label="班级报告隐私边界">
              <div class="privacy-top">
                <div class="ring-wrap">
                  <svg class="ring-svg" viewBox="0 0 96 96" aria-hidden="true">
                    <circle class="ring-track" cx="48" cy="48" r="39"/>
                    <circle class="ring-bar" id="privacy-ring" cx="48" cy="48" r="39" pathLength="100"/>
                  </svg>
                  <div class="ring-label"><b>0</b><span>个人明细</span></div>
                </div>
                <div class="privacy-title"><h4>隐私边界</h4><p>报告只给四个聚合数字与每日趋势，看不到任何具体孩子。</p></div>
              </div>
              <div class="p-check"><svg class="ic" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg><div><b>只返回聚合值</b><small>接口从不返回任何个人存档内容</small></div></div>
              <div class="p-check"><svg class="ic" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><div><b>只有身份哈希</b><small>成员无姓名、头像或账号信息</small></div></div>
              <div class="p-check"><svg class="ic" viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z"/></svg><div><b>班级码不可反推成员</b><small>任何人拿到班级码都只能看统计</small></div></div>
              <div class="p-check"><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg><div><b>人数少于班级总数？</b><small>说明部分成员未开启自动同步或从未上传存档</small></div></div>
            </aside>
          </div>
        </div>

        <!-- 云端同步：对应 cloud-sync.md 的身份 / 防抖 / 乐观锁 -->
        <div id="cview-sync" hidden>
          <div class="sync-view-wrap">
            <div class="sync-grid">
              <div class="g-card">
                <div class="g-card-h"><b>两种身份 · GitHub 为主</b><span>identity_hash</span></div>
                <button class="btn btn-ghost" type="button" id="gh-login-btn">用 GitHub 授权登录</button>
                <div class="sync-status" id="gh-login-state">未登录：进度默认只存本机，不登录也能 100% 离线学习。</div>
                <details class="sync-details" id="sync-details">
                  <summary>同步码登录（备用方式 · 默认折叠）</summary>
                  <input class="sync-input" id="sync-code-input" type="text" minlength="6" maxlength="64" placeholder="自设 6–64 位同步码（服务端只存哈希）" aria-label="同步码输入">
                  <button class="mini-btn blue" type="button" id="bind-code-btn">绑定同步码并迁移旧档</button>
                  <div class="sync-status mt8" id="bind-code-status">已用同步码存过档？登录后一键绑定迁移到 GitHub 身份，不丢数据、不删原档。</div>
                </details>
                <div class="lg-note">统一规则：同步码身份 = sha256(同步码)；GitHub 身份 = sha256("gh:" + id)。同一 GitHub 账号四端共用一份存档。</div>
              </div>

              <div class="g-card">
                <div class="g-card-h"><b>2 秒防抖自动同步</b><span>validateBackup</span></div>
                <button class="switch-pill on" type="button" id="autosync-btn" aria-pressed="true">进度 / 积分变动时自动同步</button>
                <div class="sync-big-xp">本机 XP：<span id="local-xp-val">1,280</span></div>
                <div class="debounce-track"><i id="debounce-bar"></i></div>
                <div class="switch-wrap">
                  <button class="mini-btn blue" type="button" id="sim-xp-btn">本机 XP +10</button>
                  <button class="mini-btn" type="button" id="sim-fail-btn">下次上传模拟网络失败</button>
                </div>
                <div class="sync-status ok" id="sync-status" aria-live="polite">已于本机就绪 · 任何 XP / 宝石 / 错题变动都会防抖 2 秒后上传</div>
                <div class="lg-note">手动「下载进度」导入前会先跑 validateBackup 校验 BackupEnvelope v1 信封完整性，损坏存档不会导入。</div>
              </div>

              <div class="g-card">
                <div class="g-card-h"><b>乐观锁：多设备不互覆盖</b><span>409 Conflict</span></div>
                <div class="lock-nodes">
                  <div class="ln-card"><b>设备 A</b><span id="ts-a">105</span></div>
                  <div class="ln-card cloud"><b>云端 D1</b><span id="ts-cloud">105</span></div>
                  <div class="ln-card"><b>设备 B</b><span id="ts-b">100</span></div>
                </div>
                <div class="lock-banner" id="lock-banner">初始状态：云端与 A 都是 updatedAt = 105，B 还拿着旧时间戳 100。试着上传看看：</div>
                <div class="switch-wrap">
                  <button class="mini-btn blue" type="button" id="up-a-btn">A 上传（105）</button>
                  <button class="mini-btn" type="button" id="up-b-btn">B 上传旧档</button>
                  <button class="mini-btn green" type="button" id="dl-b-btn">B 下载最新</button>
                </div>
                <div class="lg-note">每次上传带上次看到的 expectedUpdatedAt；若与云端不一致返回 409，提示「请先下载再上传」，绝不静默覆盖。</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 功能总览剩余真实能力补全 -->
      <div class="more-feat reveal">
        <div class="mf-head">
          <b>来自文档《功能总览》的其它能力</b>
          <span>点击卡片直达 /features/ 与指南对应说明</span>
        </div>
        <div class="mf-grid">
          <a class="mf-item" href="/features/">
            <svg class="ic" viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z"/></svg>
            <div><b>AI 讲解（主动触发）</b><small>默认免费网关 Kilo / OpenCode，可自定义接口地址与模型；未配 Key 返回 501 优雅降级</small></div>
          </a>
          <a class="mf-item" href="/guide/">
            <svg class="ic" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg>
            <div><b>多出版社版本教材</b><small>人教、沪教、北师大、苏教、外研、译林等 13 个出版社体系；同学科不同版本内容不同</small></div>
          </a>
          <a class="mf-item" href="/guide/">
            <svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
            <div><b>教材中心 1,886 本目录</b><small>来自开源 ChinaTextbook 真实课本目录，按学段 → 出版社 → 学科 → 年级/册分组</small></div>
          </a>
          <a class="mf-item" href="/features/">
            <svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            <div><b>家长设置 · 时长上限</b><small>支持设置每日学习时间上限，纯本机配置、不收集孩子任何个人信息</small></div>
          </a>
          <a class="mf-item" href="/guide/faq">
            <svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>
            <div><b>JSON 存档备份</b><small>「我的 → 数据 · 存档备份」导出 / 导入 JSON，跨端互通；不上云也能换机迁移</small></div>
          </a>
          <a class="mf-item" href="/features/">
            <svg class="ic" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
            <div><b>深色模式</b><small>跟随系统或手动切换，护眼学习界面与本页深色主题同源理念</small></div>
          </a>
        </div>
      </div>
    </div>
  </section>

  <!-- 5. 文档导航 Hub：1:1 对齐 Vercel 上的 china-study-docs -->
  <section class="docs-sec" id="docs" data-nav="docs">
    <div class="wrap">
      <div class="docs-banner reveal">
        <div class="docs-banner-l">
          <svg class="docs-logo-xl" aria-hidden="true"><use href="#csf-logo"/></svg>
          <div>
            <h2>聪聪学堂 文档</h2>
            <div class="docs-banner-sub">四端 / 四学段 · 免费公益 —— 你的 Vercel 文档站完整目录，已融合进本页导航与离线搜索</div>
            <div class="docs-tags">
              <span class="mini-badge indigo">Valaxy ^1.6.0</span>
              <span class="mini-badge">valaxy-theme-press</span>
              <span class="mini-badge">Vercel · china-study-docs</span>
              <span class="mini-badge">zh-CN / English</span>
            </div>
          </div>
        </div>
        <div class="docs-banner-r">
          <a class="btn btn-docs" href="/guide/">阅读文档首页</a>
          <button class="btn btn-ghost open-search-btn" type="button">搜索文档 Ctrl K</button>
          <a class="btn btn-ghost" href="/en/">English ↗</a>
        </div>
      </div>

      <div class="docs-search-card reveal">
        <div class="ds-input-wrap">
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <input class="ds-input" id="docs-inline-input" type="text" placeholder="内联搜索文档章节：试试 乐观锁 / SRS / 黄金向量 / 1.7 MB / Tauri / 红心…" autocomplete="off" aria-label="内联搜索文档章节">
          <button class="kbd open-search-btn" type="button" title="打开居中搜索弹窗">Ctrl K</button>
        </div>
        <div class="ds-results-meta">
          <span id="ds-count" aria-live="polite">推荐章节（输入关键词筛选全部文档）</span>
          <span>点击结果直达对应章节 · 支持正文全文检索</span>
        </div>
        <div class="ds-results" id="ds-results"></div>
      </div>

      <!-- 严格按 valaxy.config.ts 的 8 个 nav 栏目与 sidebar 章节生成 -->
      <div class="docs-grid" id="docs-grid">
        <article class="d-card reveal" data-cat="指南" style="--d:.02s">
          <div class="d-card-h"><a href="/guide/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg></span>指南</a><span class="d-path">/guide/</span></div>
          <div class="d-links">
            <a href="/guide/" data-keywords="介绍 免费 公益 MIT 四端 四学段 1886 教材 出版社"><span>项目简介</span><span>/</span></a>
            <a href="/guide/getting-started" data-keywords="clone npm install build:data Node 22 环境变量 Key 501"><span>快速开始</span><span>↗</span></a>
            <a href="/guide/local-development" data-keywords="gen content coverage 题库校验 build data 开发"><span>本地开发</span><span>↗</span></a>
            <a href="/guide/faq" data-keywords="收费 联网 换设备 迁移 JSON 1.7 MB 桌面退出 iOS"><span>常见问题</span><span>↗</span></a>
            <a href="/guide/privacy" data-keywords="本地优先 最小权限 不追踪 csf-progress-v1 儿童隐私 scope token"><span>数据与隐私</span><span>↗</span></a>
            <a href="/guide/performance" data-keywords="首屏 LRU 12 本 主线程 JSON 防抖 节流 Service Worker 缓存"><span>性能与存储</span><span>↗</span></a>
            <a href="/guide/changelog" data-keywords="版本 更新 v3.7.7 changelog release"><span>更新日志</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="功能" style="--d:.05s">
          <div class="d-card-h"><a href="/features/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></span>功能</a><span class="d-path">/features/</span></div>
          <div class="d-links">
            <a href="/features/" data-keywords="AI 讲解 Kilo OpenCode 网关 家长设置 深色模式 题型"><span>功能总览</span><span>/</span></a>
            <a href="/features/teaching-philosophy" data-keywords="先教学后答题 这是什么 记住这个 容易错 小妙招 教学卡 3412"><span>教学设计与学习闭环</span><span>↗</span></a>
            <a href="/features/offline-audio" data-keywords="离线语音 491 5.1MB zip Cache Storage 测速 镜像 16 条"><span>离线语音包</span><span>↗</span></a>
            <a href="/features/cloud-sync" data-keywords="GitHub 登录 同步码 乐观锁 409 updatedAt HttpOnly HMAC 防抖"><span>云端同步与 GitHub 登录</span><span>↗</span></a>
            <a href="/features/class-report" data-keywords="班级码 6 位 聚合统计 平均经验 完成课程 星星 隐私"><span>班级绑定与学习报告</span><span>↗</span></a>
            <a href="/features/gamification" data-keywords="经验 XP 红心 宝石 护盾 连胜 联赛 成就 宝箱 确定性 economy"><span>游戏化系统详解</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="架构" style="--d:.08s">
          <div class="d-card-h"><a href="/architecture/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/></svg></span>架构</a><span class="d-path">/architecture/</span></div>
          <div class="d-links">
            <a href="/architecture/" data-keywords="架构总览 单一源码 out Next.js Express"><span>总览</span><span>/</span></a>
            <a href="/architecture/four-platforms" data-keywords="Tauri 托盘 Node 子进程 Capacitor 纯原生 Java WebView 硬跳转"><span>四端设计</span><span>↗</span></a>
            <a href="/architecture/monorepo" data-keywords="monorepo apps packages workspace 目录结构 npm workspace"><span>Monorepo 结构</span><span>↗</span></a>
            <a href="/architecture/ai-server" data-keywords="Express 8787 quiz explain story tts EdgeTTS GEC LLM_API_KEY"><span>AI 后端</span><span>↗</span></a>
            <a href="/architecture/cloud-api" data-keywords="Cloudflare Workers D1 api.tanle.cc.cd snapshot identity_hash Bearer X-Sync-Code"><span>云端 API</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="构建" style="--d:.11s">
          <div class="d-card-h"><a href="/build/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="M14 7l-5 5 5 5M4 4h16v16H4z"/></svg></span>构建</a><span class="d-path">/build/</span></div>
          <div class="d-links">
            <a href="/build/" data-keywords="构建总览 打包 产物 流程"><span>构建与打包</span><span>/</span></a>
            <a href="/build/web" data-keywords="Web 静态站 build:web output export 托管"><span>Web 静态站</span><span>↗</span></a>
            <a href="/build/desktop" data-keywords="桌面 Tauri NSIS MSI 安装包 cargo Rust"><span>桌面端 (Tauri)</span><span>↗</span></a>
            <a href="/build/mobile" data-keywords="移动端 Capacitor Android 安卓 gradlew JDK 21 APK iOS Xcode"><span>移动端 (Capacitor)</span><span>↗</span></a>
            <a href="/build/docker" data-keywords="Docker docker compose 镜像 8787 部署"><span>Docker 部署</span><span>↗</span></a>
            <a href="/build/release" data-keywords="发布 tag workflow GitHub Actions 产物 SHA256"><span>发布流程与产物</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="下载" style="--d:.05s">
          <div class="d-card-h"><a href="/download/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg></span>下载</a><span class="d-path">/download/</span></div>
          <div class="d-links">
            <a href="/download/" data-keywords="安装包 APK 1.7 MB NSIS MSI 便携版 离线部署包 SHA256"><span>安装包与校验说明</span><span>↗</span></a>
          </div>
          <div class="d-extra">安卓 APK 约 1.7 MB；离线语音包 zip 5.1 MB；Windows 提供 NSIS / MSI / 便携版；内网离线包附 start 脚本。</div>
          <div class="d-links mt8">
            <a href="https://github.com/tanle-mtr/ChinaStudyFree/releases/latest" data-keywords="GitHub Releases latest v3.7.7 下载 最新版" target="_blank" rel="noopener noreferrer"><span>GitHub Releases 直链</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="赞助" style="--d:.08s">
          <div class="d-card-h"><a href="/sponsor/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="M12 21s-8-4.7-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 6.3-8 11-8 11z"/></svg></span>赞助</a><span class="d-path">/sponsor/</span></div>
          <div class="d-links">
            <a href="/sponsor/" data-keywords="赞助 打赏 咖啡 微信 二维码 自愿 公益"><span>支持项目</span><span>↗</span></a>
          </div>
          <div class="d-extra">完全免费、无广告、无内购；赞助与否不影响任何功能。不花钱也可以 Star、提 Issue、反馈题目错误。</div>
          <div class="d-links mt8">
            <a href="https://github.com/tanle-mtr/ChinaStudyFree" data-keywords="Star 收藏 仓库 star GitHub 支持" target="_blank" rel="noopener noreferrer"><span>给仓库点 Star ↗</span><span>↗</span></a>
          </div>
        </article>

        <article class="d-card reveal" data-cat="贡献" style="--d:.11s">
          <div class="d-card-h"><a href="/contributing/"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg></span>贡献</a><span class="d-path">/contributing/</span></div>
          <div class="d-links">
            <a href="/contributing/" data-keywords="参与 Issue PR 分支 type-check lint 单测 CI 黄金向量 golden-vectors 同步说明"><span>如何参与</span><span>/</span></a>
            <a href="/contributing/code-style" data-keywords="代码规约 bookId ASCII 硬跳转 题目三定律 命名 格式"><span>代码规约</span><span>↗</span></a>
            <a href="/contributing/golden-vector-tests" data-keywords="黄金向量 golden-vectors.json Swift GoldenVectorTests 9 个核心模块 确定性"><span>黄金向量测试</span><span>↗</span></a>
          </div>
          <div class="d-extra">安全与隐私漏洞请勿公开提 Issue，按 SECURITY.md 的私有渠道报告。</div>
        </article>

        <article class="d-card reveal" data-cat="更新日志" style="--d:.14s">
          <div class="d-card-h"><a href="/guide/changelog"><span class="d-ico"><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>更新日志</a><span class="d-path">/guide/changelog</span></div>
          <div class="rel-box"><b>v3.7.7</b>清理遗留 bug 与数据安全加固（提交 01a9d6ee，Vercel 最新生产部署）</div>
          <div class="rel-box"><b>v3.7.6</b>云存档端到端验证 + 跨端错题修复</div>
          <div class="rel-box"><b>v3.7.5</b>GitHub 授权登录成为默认主路径，同步码降级为备用</div>
          <div class="d-links">
            <a href="/guide/changelog" data-keywords="完整 changelog 历史 版本记录"><span>查看完整更新日志</span><span>↗</span></a>
          </div>
        </article>
      </div>

      <div class="docs-meta-strip reveal">
        <div class="dm-cell">
          <small>BUILD & DEPLOY</small>
          <b>pnpm build → dist（valaxy build --ssg）</b>
          <span>vercel.json：cleanUrls: true · installCommand: pnpm install</span>
        </div>
        <div class="dm-cell">
          <small>GIT INTEGRATION</small>
          <b>tanle-mtr/ChinaStudyFree · rootDirectory: docs</b>
          <span>监听 main 分支自动构建生产环境</span>
        </div>
        <div class="dm-cell">
          <small>PRODUCTION SYNC</small>
          <b>commit 01a9d6ee · 与线上生产部署一致</b>
          <span>本地源码、GitHub main、Vercel 生产版本三者核对一致</span>
        </div>
        <div class="dm-cell">
          <small>OPEN COLLABORATION</small>
          <b><a href="https://github.com/tanle-mtr/ChinaStudyFree/edit/main/docs/pages/index.md" target="_blank" rel="noopener noreferrer">在 GitHub 编辑文档 ↗</a></b>
          <span>editLink 规则：/edit/main/docs/pages/:path · 支持中英双语</span>
        </div>
      </div>
    </div>
  </section>

  <!-- CTA -->
  <section class="cta-section" id="get-started">
    <div class="wrap">
      <div class="cta-kicker reveal">FREE FOREVER · OFFLINE FIRST · MIT LICENSE</div>
      <h2 class="cta-h2 reveal" style="--d:.06s">把学习还给每一个孩子，<br><span class="grad-word">现在就能开始。</span></h2>
      <p class="cta-sub reveal" style="--d:.12s">下载安装包即刻离线学习；想自己部署、二次开发或一起补教材，文档站里有从环境准备到四端打包的完整步骤。</p>
      <div class="cta-btns reveal" style="--d:.18s">
        <a class="btn btn-docs btn-lg" href="/download/">前往文档下载页</a>
        <a class="btn btn-ghost btn-lg" href="/guide/getting-started">快速开始指南</a>
        <a class="btn btn-ghost btn-lg" href="https://github.com/tanle-mtr/ChinaStudyFree/releases/latest" target="_blank" rel="noopener noreferrer">GitHub Releases ↗</a>
      </div>

      <div class="dl-matrix">
        <article class="dl-card reveal" style="--d:.08s">
          <div class="dl-top"><svg class="ic" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10 18h4"/></svg><span class="mini-badge green">纯原生</span></div>
          <h3>安卓 APK · 约 1.7 MB</h3>
          <p>纯原生 Java 实现，零 WebView、零第三方依赖，只申请 INTERNET 权限。附离线语音包 zip（5.1 MB）。</p>
          <div class="dl-meta">仓库为演示签名密钥，上架请换自有私钥</div>
        </article>
        <article class="dl-card reveal" style="--d:.14s">
          <div class="dl-top"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg><span class="mini-badge indigo">Tauri v2</span></div>
          <h3>Windows 安装包</h3>
          <p>NSIS 安装向导、MSI 批量分发包、Portable 绿色版任选；装完即离线可用，常驻系统托盘。</p>
          <div class="dl-meta">x64 .exe · .msi · Portable .zip</div>
        </article>
        <article class="dl-card reveal" style="--d:.2s">
          <div class="dl-top"><svg class="ic" viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/></svg><span class="mini-badge">iOS</span></div>
          <h3>iOS 未签名 IPA</h3>
          <p>CI 在 macOS + Xcode 自动产出未签名 IPA，需要自行签名或用 Xcode 归档安装。</p>
          <div class="dl-meta">Actions Artifacts · cap sync ios</div>
        </article>
        <article class="dl-card reveal" style="--d:.26s">
          <div class="dl-top"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg><span class="mini-badge">内网</span></div>
          <h3>离线 / Docker 部署</h3>
          <p>离线部署包含静态站、AI 后端与 start.sh / start.ps1，适合学校内网无网环境一键启动。</p>
          <div class="dl-meta">:8787 同端口提供站点与接口</div>
        </article>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="brand" href="#hero">
          <svg class="docs-logo" aria-hidden="true"><use href="#csf-logo"/></svg>
          <span>聪聪学堂 · ChinaStudyFree</span>
        </a>
        <p>本页功能已与 Vercel 上的《聪聪学堂 文档》（china-study-docs）对齐并融合</p>
      </div>
      <nav class="footer-links" aria-label="文档站导航">
        <a href="/guide/">指南</a>
        <a href="/features/">功能</a>
        <a href="/architecture/">架构</a>
        <a href="/build/">构建</a>
        <a href="/download/">下载</a>
        <a href="/sponsor/">赞助</a>
        <a href="/contributing/">贡献</a>
        <a href="/guide/changelog">更新日志</a>
      </nav>
    </div>
    <div class="footer-bottom">
      <span>Released under the MIT License. · Copyright © 2026 聪聪学堂 / ChinaStudyFree</span>
      <span>致谢：<a href="https://github.com/caiyanqi/ChinaStudyFree" target="_blank" rel="noopener noreferrer">caiyanqi/ChinaStudyFree</a> · <a href="https://github.com/TapXWorld/ChinaTextbook" target="_blank" rel="noopener noreferrer">ChinaTextbook</a> · 语音参考 <a href="https://github.com/rany2/edge-tts" target="_blank" rel="noopener noreferrer">rany2/edge-tts</a>（MIT）</span>
    </div>
    <div class="footer-bottom" style="margin-top:8px;color:#4f535b">
      <span>说明：教学进度、班级指标、测速延迟为交互演示数值；经济公式、代码片段、教学卡结构、黄金向量与文档链接均取自真实仓库与文档站。</span>
    </div>
  </div>
</footer>

<!-- 文档搜索弹窗（离线全文索引，Ctrl + K 唤起） -->
<div class="modal-backdrop" id="search-modal-backdrop" role="dialog" aria-modal="true" aria-label="搜索聪聪学堂文档">
  <div class="search-modal">
    <div class="sm-input-row">
      <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
      <input class="sm-input" id="sm-input" type="text" placeholder="搜索文档标题、规则、命令或数值（如：乐观锁 / SRS / 红心 / 8787）…" autocomplete="off" aria-label="输入文档搜索关键词">
      <button class="sm-esc" id="sm-close-btn" type="button">ESC</button>
    </div>
    <div class="sm-body" id="sm-body" role="listbox" aria-label="文档搜索结果"></div>
    <div class="sm-foot">
      <span><b>↑ ↓</b> 选择 &nbsp; <b>Enter</b> 直达章节 &nbsp; <b>Esc</b> 关闭</span>
      <span id="sm-count">本地离线索引 · 无需联网</span>
    </div>
  </div>
</div>
  </div>
</template>

<style>
/* 全量作用域在 .csf-showcase 下，SSG 直接输出样式，离开首页不影响文档内页 */


/* ==========================================================================
   ChinaStudyFree · Linear 风格单文件演示页
   设计令牌遵循 linear.app 深色原生体系（内联无外部依赖）
   ========================================================================== */
:root:has(.csf-showcase) {
  --bg:#08090a;--bg-deep:#010102;--panel:#0f1011;--surface:#191a1b;--elev:#1f2024;
  --text:#f7f8f8;--text-2:#d0d6e0;--muted:#8a8f98;--dim:#62666d;
  --brand:#5e6ad2;--accent:#7170ff;--accent-2:#828fff;--lavender:#7a7fad;
  --green:#27a644;--emerald:#10b981;--amber:#d29922;--red:#e5484d;
  --line:rgba(255,255,255,.08);--line-soft:rgba(255,255,255,.05);--line-strong:rgba(255,255,255,.14);
  --font-sans:"Inter Variable",Inter,-apple-system,BlinkMacSystemFont,"Segoe UI Variable","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;
  --font-mono:"Berkeley Mono","Cascadia Code","SF Mono","JetBrains Mono",Consolas,ui-monospace,monospace;
  --ease:cubic-bezier(.16,1,.3,1);
  --nav-h:64px;
}
.csf-showcase *, .csf-showcase *::before, .csf-showcase *::after {box-sizing:border-box;margin:0;padding:0}
:root:has(.csf-showcase) {scroll-behavior:smooth;background:var(--bg);color-scheme:dark}
.csf-showcase {
  font-family:var(--font-sans);font-size:16px;font-weight:400;line-height:1.5;
  color:var(--text);background:var(--bg);
  font-feature-settings:"cv01" 1,"ss03" 1;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  overflow-x:hidden;overflow-x:clip;
}
.csf-showcase a {color:inherit;text-decoration:none}
.csf-showcase button {font:inherit;color:inherit;cursor:pointer}
.csf-showcase img, .csf-showcase svg {display:block}
.csf-showcase ::selection {background:rgba(113,112,255,.34);color:#fff}
.csf-showcase :focus-visible {outline:2px solid var(--accent-2);outline-offset:3px;border-radius:4px}
.csf-showcase .svg-defs {position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}
.csf-showcase .sr-only {position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.csf-showcase .wrap {width:min(1184px,calc(100% - 64px));margin-inline:auto}
.csf-showcase .ic {width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.csf-showcase .mono {font-family:var(--font-mono)}
.csf-showcase .muted {color:var(--muted)}

/* 按钮体系：6px 圆角、低透明表面、品牌靛蓝仅用于主行动点 */
.csf-showcase .btn {
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:40px;padding:0 16px;border-radius:6px;border:1px solid transparent;
  font-size:14px;font-weight:510;letter-spacing:-.01em;white-space:nowrap;
  transition:background .2s,border-color .2s,color .2s,transform .2s,box-shadow .25s;
}
.csf-showcase .btn:active {transform:translateY(1px)}
.csf-showcase .btn-primary {
  color:#fff;background:linear-gradient(180deg,#6b75e4 0%,#5e6ad2 100%);
  border-color:rgba(255,255,255,.16);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 1px 2px rgba(0,0,0,.4),0 10px 30px -10px rgba(94,106,210,.6);
}
.csf-showcase .btn-primary:hover {background:linear-gradient(180deg,#7a85f0 0%,#7170ff 100%);transform:translateY(-1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.24),0 14px 34px -10px rgba(113,112,255,.55)}
.csf-showcase .btn-ghost {background:rgba(255,255,255,.025);border-color:var(--line);color:var(--text-2);box-shadow:inset 0 1px 0 rgba(255,255,255,.03)}
.csf-showcase .btn-ghost:hover {background:rgba(255,255,255,.055);border-color:var(--line-strong);color:var(--text)}
.csf-showcase .btn-lg {min-height:44px;padding:0 20px;font-size:14.5px}
.csf-showcase .btn-sm {min-height:32px;padding:0 11px;font-size:12.5px;border-radius:6px}

/* 顶部毛玻璃导航 */
.csf-showcase .site-header {
  position:fixed;inset:0 0 auto 0;z-index:100;height:var(--nav-h);
  background:rgba(8,9,10,.56);border-bottom:1px solid transparent;
  backdrop-filter:blur(20px) saturate(165%);-webkit-backdrop-filter:blur(20px) saturate(165%);
  transition:background .35s,border-color .35s,box-shadow .35s;
}
.csf-showcase .site-header.scrolled {background:rgba(8,9,10,.84);border-bottom-color:var(--line-soft);box-shadow:0 12px 40px -24px rgba(0,0,0,.8)}
.csf-showcase .nav-inner {width:min(1240px,calc(100% - 48px));height:100%;margin-inline:auto;display:flex;align-items:center;justify-content:space-between;gap:20px}
.csf-showcase .brand {display:inline-flex;align-items:center;gap:10px;font-size:14.5px;font-weight:560;letter-spacing:-.02em;color:var(--text)}
.csf-showcase .brand-mark {width:25px;height:25px;flex:none}
.csf-showcase .brand-sub {font-family:var(--font-mono);font-size:11px;font-weight:400;color:var(--dim);padding-left:10px;border-left:1px solid var(--line);letter-spacing:-.01em}
.csf-showcase .nav-links {display:flex;align-items:center;gap:2px;list-style:none}
.csf-showcase .nav-link {position:relative;display:inline-flex;align-items:center;height:32px;padding:0 11px;border-radius:6px;font-size:13px;font-weight:510;color:var(--muted);transition:color .2s,background .2s}
.csf-showcase .nav-link:hover {color:var(--text);background:rgba(255,255,255,.035)}
.csf-showcase .nav-link.active {color:var(--text)}
.csf-showcase .nav-link.active::after {content:"";position:absolute;left:11px;right:11px;bottom:1px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--accent-2),transparent)}
.csf-showcase .nav-actions {display:flex;align-items:center;gap:8px}
.csf-showcase .icon-btn {
  width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;
  border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted);
  transition:color .2s,background .2s,border-color .2s;
}
.csf-showcase .icon-btn:hover {color:var(--text);background:rgba(255,255,255,.05);border-color:var(--line-soft)}
.csf-showcase .menu-toggle {display:none}
.csf-showcase .mobile-panel {
  display:none;position:absolute;top:calc(var(--nav-h) + 6px);left:16px;right:16px;
  padding:10px;border-radius:12px;background:rgba(15,16,17,.97);
  border:1px solid var(--line);box-shadow:0 24px 60px rgba(0,0,0,.6);
  backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
}
.csf-showcase .site-header.open .mobile-panel {display:flex;flex-direction:column;gap:4px}
.csf-showcase .mobile-panel a {display:flex;align-items:center;justify-content:space-between;padding:11px 12px;border-radius:8px;font-size:14px;color:var(--text-2)}
.csf-showcase .mobile-panel a:hover {background:rgba(255,255,255,.05);color:var(--text)}
.csf-showcase .mobile-panel .mobile-cta {margin-top:6px;background:var(--brand);color:#fff;justify-content:center;font-weight:510}
.csf-showcase .nav-progress {position:absolute;left:0;bottom:-1px;width:100%;height:1px;transform-origin:left center;transform:scaleX(var(--page-p,0));background:linear-gradient(90deg,var(--brand),var(--accent-2));pointer-events:none}

/* 右侧章节指示器 */
.csf-showcase .section-rail {position:fixed;right:24px;top:50%;transform:translateY(-50%);z-index:80;display:flex;flex-direction:column;align-items:center;gap:12px}
.csf-showcase .rail-dot {position:relative;width:8px;height:8px;border-radius:99px;border:0;background:rgba(255,255,255,.16);transition:height .3s var(--ease),background .3s}
.csf-showcase .rail-dot:hover {background:rgba(255,255,255,.4)}
.csf-showcase .rail-dot.active {height:24px;background:var(--accent)}
.csf-showcase .rail-dot span {position:absolute;right:18px;top:50%;transform:translate(6px,-50%);opacity:0;pointer-events:none;white-space:nowrap;font-size:11px;color:var(--text-2);padding:4px 9px;border-radius:6px;background:rgba(25,26,27,.95);border:1px solid var(--line);transition:opacity .2s,transform .2s}
.csf-showcase .rail-dot:hover span {opacity:1;transform:translate(0,-50%)}

/* 滚动显现（仅在 JS 可用时先隐藏，保证无 JS 可读） */
html.js .csf-showcase .reveal {opacity:0;transform:translateY(28px);transition:opacity .9s var(--ease),transform .9s var(--ease);transition-delay:var(--d,0s)}
html.js .csf-showcase .reveal.in {opacity:1;transform:none}

/* ==========================================================================
   1. Hero：极光、细网格、大号渐变标题、3D 浮动 UI 模型
   ========================================================================== */
.csf-showcase .hero {position:relative;padding:154px 0 96px;overflow:hidden;text-align:center}
.csf-showcase .hero::before {
  content:"";position:absolute;inset:0;pointer-events:none;
  background-image:linear-gradient(rgba(255,255,255,.034) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.034) 1px,transparent 1px);
  background-size:64px 64px;
  -webkit-mask-image:radial-gradient(ellipse 62% 52% at 50% 24%,#000 18%,transparent 78%);
  mask-image:radial-gradient(ellipse 62% 52% at 50% 24%,#000 18%,transparent 78%);
}
.csf-showcase .hero-aurora {position:absolute;inset:0;pointer-events:none;overflow:hidden}
.csf-showcase .hero-aurora::before {content:"";position:absolute;top:-260px;left:50%;transform:translateX(-50%);width:1060px;height:620px;border-radius:50%;background:radial-gradient(circle,rgba(94,106,210,.27) 0%,rgba(113,112,255,.1) 36%,transparent 70%);filter:blur(28px)}
.csf-showcase .hero-aurora::after {content:"";position:absolute;top:70px;left:50%;transform:translateX(-50%);width:min(980px,90vw);height:1px;background:linear-gradient(90deg,transparent 5%,rgba(130,143,255,.5) 50%,transparent 95%);box-shadow:0 0 24px rgba(113,112,255,.45)}
.csf-showcase .hero-inner {position:relative;z-index:2}
.csf-showcase .hero-pill {
  display:inline-flex;align-items:center;gap:10px;padding:6px 12px 6px 10px;border-radius:999px;
  background:rgba(94,106,210,.09);border:1px solid rgba(130,143,255,.24);
  color:#cfd4ff;font-size:12.5px;font-weight:510;box-shadow:inset 0 1px 0 rgba(255,255,255,.06);
  transition:background .2s,border-color .2s;
}
.csf-showcase .hero-pill:hover {background:rgba(94,106,210,.15);border-color:rgba(130,143,255,.4)}
.csf-showcase .pulse-dot {width:7px;height:7px;border-radius:50%;background:var(--emerald);box-shadow:0 0 0 0 rgba(16,185,129,.5);animation:pulseDot 2.4s infinite}
.csf-showcase .pill-sep {width:1px;height:12px;background:rgba(255,255,255,.15)}
.csf-showcase .pill-mono {font-family:var(--font-mono);font-size:11.5px;color:#aeb8ff}
.csf-showcase .hero-title {margin:28px 0 22px;font-size:clamp(46px,8.4vw,100px);font-weight:560;line-height:1.04;letter-spacing:-.05em}
.csf-showcase .title-en {
  display:block;padding-bottom:.06em;
  background:linear-gradient(180deg,#ffffff 12%,#d9dcec 58%,#8b95d6 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
}
.csf-showcase .title-cn {
  display:block;margin-top:12px;font-size:clamp(28px,4.5vw,54px);font-weight:530;letter-spacing:-.035em;line-height:1.2;
  background:linear-gradient(100deg,#f7f8f8 12%,#b9c0ff 46%,#7170ff 72%,#e0e4ff 94%);
  background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
  animation:sheen 10s ease-in-out infinite;
}
.csf-showcase .hero-sub {max-width:800px;margin:0 auto;color:var(--muted);font-size:clamp(15px,1.45vw,17px);line-height:1.78;letter-spacing:-.012em}
.csf-showcase .hero-sub strong {color:var(--text-2);font-weight:510}
.csf-showcase .hero-ctas {display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:32px}
.csf-showcase .repo-clone {
  margin:18px auto 0;display:inline-flex;align-items:center;gap:10px;max-width:100%;
  padding:5px 6px 5px 13px;border-radius:8px;background:rgba(255,255,255,.02);border:1px solid var(--line-soft);
  font-family:var(--font-mono);font-size:12px;color:var(--muted);
}
.csf-showcase .repo-clone code {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.csf-showcase .copy-btn {
  display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:5px;border:1px solid var(--line-soft);
  background:rgba(255,255,255,.04);color:var(--text-2);font-size:11px;font-family:var(--font-sans);flex:none;
  transition:background .2s,color .2s,border-color .2s;
}
.csf-showcase .copy-btn:hover {background:rgba(255,255,255,.08);color:var(--text)}
.csf-showcase .copy-btn.ok {color:#8ef0b8;border-color:rgba(16,185,129,.3);background:rgba(16,185,129,.1)}

/* Hero 主 UI 模型 */
.csf-showcase .hero-stage {position:relative;width:min(1060px,calc(100% - 48px));margin:62px auto 0;perspective:1600px}
.csf-showcase .hero-mockup {
  position:relative;border-radius:16px;overflow:hidden;text-align:left;
  background:linear-gradient(180deg,#141519 0%,#0c0d0f 100%);
  border:1px solid rgba(255,255,255,.11);
  box-shadow:0 0 0 1px rgba(0,0,0,.75),0 40px 100px -28px rgba(0,0,0,.9),0 0 130px -32px rgba(94,106,210,.38),inset 0 1px 0 rgba(255,255,255,.08);
  transform:rotateX(var(--rx,12deg)) rotateY(var(--ry,0deg));transform-style:preserve-3d;
  will-change:transform;transition:transform .18s ease-out;
}
.csf-showcase .win-bar {height:42px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:rgba(255,255,255,.022);border-bottom:1px solid var(--line-soft)}
.csf-showcase .win-dots {display:flex;align-items:center;gap:6px}
.csf-showcase .win-dots i {width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.05)}
.csf-showcase .win-addr {display:inline-flex;align-items:center;gap:7px;padding:4px 12px;border-radius:6px;background:rgba(0,0,0,.28);border:1px solid var(--line-soft);font:11px var(--font-mono);color:var(--muted)}
.csf-showcase .win-addr svg {width:11px;height:11px;color:var(--emerald)}
.csf-showcase .win-status {font:10.5px var(--font-mono);color:#8be5b2;display:inline-flex;align-items:center;gap:6px}
.csf-showcase .app-grid {display:grid;grid-template-columns:196px minmax(0,1fr) 272px;min-height:478px}
.csf-showcase .app-side {padding:14px 11px;border-right:1px solid var(--line-soft);background:rgba(255,255,255,.012);display:flex;flex-direction:column;gap:3px}
.csf-showcase .side-head {display:flex;align-items:center;gap:8px;padding:4px 8px 12px;font-size:12.5px;font-weight:560;color:var(--text-2)}
.csf-showcase .side-head img, .csf-showcase .side-head svg {width:18px;height:18px}
.csf-showcase .side-label {padding:10px 8px 5px;font-size:10px;color:var(--dim);letter-spacing:.08em;text-transform:uppercase;font-family:var(--font-mono)}
.csf-showcase .side-item {display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:6px;font-size:12px;color:var(--muted);border:1px solid transparent}
.csf-showcase .side-item .ic {width:14px;height:14px;opacity:.85}
.csf-showcase .side-item.on {background:rgba(94,106,210,.14);color:#e7eaff;border-color:rgba(113,112,255,.22)}
.csf-showcase .side-count {margin-left:auto;font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .stage-chips {display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:2px 6px}
.csf-showcase .stage-chip {padding:5px 4px;text-align:center;font-size:11px;color:var(--muted);border-radius:5px;background:rgba(255,255,255,.02);border:1px solid var(--line-soft)}
.csf-showcase .stage-chip.on {color:#d7dcff;background:rgba(94,106,210,.13);border-color:rgba(113,112,255,.25)}
.csf-showcase .side-offline {margin-top:auto;padding:10px;border-radius:8px;background:rgba(16,185,129,.055);border:1px solid rgba(16,185,129,.16);font-size:11px;color:#9cecc2;line-height:1.45}
.csf-showcase .side-offline small {display:block;color:#6fae8e;font-size:10px;margin-top:2px}

.csf-showcase .app-main {padding:20px 22px;display:flex;flex-direction:column;gap:14px;min-width:0}
.csf-showcase .lesson-top {display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--muted)}
.csf-showcase .badge-row {display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
.csf-showcase .mini-badge {display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:4px;font-size:10.5px;background:rgba(255,255,255,.04);border:1px solid var(--line-soft);color:var(--text-2)}
.csf-showcase .mini-badge.indigo {background:rgba(113,112,255,.12);border-color:rgba(113,112,255,.24);color:#cdd3ff}
.csf-showcase .mini-badge.green {background:rgba(16,185,129,.09);border-color:rgba(16,185,129,.22);color:#8ee6b6}
.csf-showcase .step-bar {height:3px;border-radius:3px;background:rgba(255,255,255,.05);overflow:hidden}
.csf-showcase .step-bar i {display:block;height:100%;width:46%;border-radius:3px;background:linear-gradient(90deg,var(--brand),var(--accent-2));box-shadow:0 0 12px rgba(113,112,255,.5)}
.csf-showcase .lesson-h3 {font-size:20px;font-weight:560;letter-spacing:-.025em;color:var(--text);line-height:1.3}
.csf-showcase .kcard {padding:15px 16px;border-radius:10px;background:linear-gradient(135deg,rgba(94,106,210,.11),rgba(255,255,255,.016));border:1px solid rgba(113,112,255,.2)}
.csf-showcase .kcard-label {display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#b9c2ff;font-weight:510}
.csf-showcase .kcard-label span:last-child {font-family:var(--font-mono);font-weight:400;color:var(--dim);font-size:10px}
.csf-showcase .kcard p {margin-top:7px;font-size:12.5px;color:var(--text-2);line-height:1.65}
.csf-showcase .frac-wrap {display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:13px;flex-wrap:wrap}
.csf-showcase .frac-svg {width:min(300px,100%);height:auto}
.csf-showcase .quiz-card {padding:13px 14px;border-radius:10px;background:rgba(255,255,255,.02);border:1px solid var(--line-soft)}
.csf-showcase .quiz-head {display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:9px}
.csf-showcase .quiz-q {font-size:14px;font-weight:510;color:var(--text);margin-bottom:10px}
.csf-showcase .quiz-opts {display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.csf-showcase .quiz-opt {padding:8px 10px;border-radius:6px;border:1px solid var(--line);background:rgba(255,255,255,.025);color:var(--text-2);font-size:12.5px;font-weight:510;text-align:center;transition:all .2s}
.csf-showcase .quiz-opt:hover {background:rgba(113,112,255,.1);border-color:rgba(113,112,255,.35);color:var(--text)}
.csf-showcase .quiz-opt.correct {background:rgba(16,185,129,.14);border-color:rgba(16,185,129,.45);color:#9ff0c4}
.csf-showcase .quiz-opt.wrong {background:rgba(229,72,77,.12);border-color:rgba(229,72,77,.4);color:#ffadaf}
.csf-showcase .quiz-fb {margin-top:9px;font-size:11.5px;color:var(--muted);min-height:18px}
.csf-showcase .quiz-fb.ok {color:#8ee6b6}.csf-showcase .quiz-fb.no {color:#ff9fa2}

.csf-showcase .app-ai {padding:16px 15px;border-left:1px solid var(--line-soft);background:rgba(255,255,255,.012);display:flex;flex-direction:column;gap:11px}
.csf-showcase .ai-head {display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:510;color:var(--text-2)}
.csf-showcase .ai-online {display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--emerald);font-weight:400}
.csf-showcase .ai-online::before {content:"";width:5px;height:5px;border-radius:50%;background:var(--emerald)}
.csf-showcase .ai-endpoint {font:10px var(--font-mono);color:var(--dim);padding:4px 7px;border-radius:4px;background:rgba(0,0,0,.25);border:1px solid var(--line-soft)}
.csf-showcase .ai-bubble {padding:11px 12px;border-radius:4px 10px 10px 10px;background:rgba(255,255,255,.04);border:1px solid var(--line);font-size:12px;color:var(--text-2);line-height:1.65}
.csf-showcase .ai-bubble strong {color:var(--text);font-weight:510}
.csf-showcase .ai-bubble ul {margin:7px 0 0 15px;color:var(--muted);font-size:11.5px}
.csf-showcase .tts-card {padding:11px 12px;border-radius:9px;background:rgba(113,112,255,.06);border:1px solid rgba(113,112,255,.18)}
.csf-showcase .tts-top {display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#cdd3ff}
.csf-showcase .tts-top span:last-child {font:10px var(--font-mono);color:var(--muted)}
.csf-showcase .eq {display:flex;align-items:center;gap:3px;height:32px;margin:10px 0 8px}
.csf-showcase .eq i {flex:1;height:30%;border-radius:2px;background:linear-gradient(180deg,#9aa5ff,var(--brand));opacity:.55;transform-origin:center;animation:eqBounce 1.2s ease-in-out infinite;animation-play-state:paused}
.csf-showcase .tts-card.playing .eq i {animation-play-state:running;opacity:1}
.csf-showcase .tts-foot {display:flex;align-items:center;justify-content:space-between;font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .tts-toggle {border:0;background:rgba(113,112,255,.16);color:#d5daff;font:11px var(--font-sans);padding:3px 8px;border-radius:4px}
.csf-showcase .ai-ask {margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:7px;border:1px solid var(--line);background:rgba(255,255,255,.025);color:var(--muted);font-size:11.5px;transition:all .2s}
.csf-showcase .ai-ask:hover {color:var(--text);border-color:rgba(113,112,255,.35);background:rgba(113,112,255,.08)}

/* 浮动卡片层 */
.csf-showcase .float-layer {position:absolute;inset:0;pointer-events:none;z-index:6}
.csf-showcase .float-anchor {position:absolute;width:268px;pointer-events:auto;opacity:0;transition:opacity 1s var(--ease),transform 1s var(--ease)}
.csf-showcase .fa-sync {top:-72px;right:-46px;width:262px;transition-delay:.25s}
.csf-showcase .fa-offline {bottom:-40px;left:-68px;width:268px;transition-delay:.4s}
.csf-showcase .fa-ci {bottom:-52px;right:-104px;width:274px;transition-delay:.55s}
body.page-ready .csf-showcase .float-anchor {opacity:1;transform:none}
.csf-showcase .float-ui {
  padding:13px 14px;border-radius:12px;background:rgba(19,20,24,.88);
  backdrop-filter:blur(20px) saturate(150%);-webkit-backdrop-filter:blur(20px) saturate(150%);
  border:1px solid rgba(255,255,255,.11);box-shadow:0 24px 60px -14px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.06);
  animation:floatY 7s ease-in-out infinite;
}
.csf-showcase .fa-offline .float-ui {animation-delay:-2.3s}
.csf-showcase .fa-ci .float-ui {animation-delay:-4.1s}
.csf-showcase .float-ui:hover {animation-play-state:paused}
.csf-showcase .f-head {display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:510;color:var(--text)}
.csf-showcase .f-head-l {display:flex;align-items:center;gap:7px}
.csf-showcase .f-icon {width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:rgba(113,112,255,.13);color:#aab4ff;border:1px solid rgba(113,112,255,.2)}
.csf-showcase .f-icon.green {background:rgba(16,185,129,.1);color:#7fe7ad;border-color:rgba(16,185,129,.22)}
.csf-showcase .sync-devices {display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:11px 0 9px}
.csf-showcase .sync-dev {display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 3px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft);font-size:10.5px;color:var(--text-2)}
.csf-showcase .sync-dev svg {width:15px;height:15px;color:#aab4ff}
.csf-showcase .sync-dev small {font:9px var(--font-mono);color:var(--emerald)}
.csf-showcase .f-foot {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .offline-nums {display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:11px 0 9px}
.csf-showcase .offline-num {padding:6px 6px;border-radius:6px;background:rgba(255,255,255,.025);text-align:center}
.csf-showcase .offline-num b {display:block;font:560 15px var(--font-mono);color:var(--text)}
.csf-showcase .offline-num span {font-size:10px;color:var(--muted)}
.csf-showcase .ci-lines {margin-top:9px;font:11px/1.8 var(--font-mono);display:flex;flex-direction:column}
.csf-showcase .ci-lines .cmd {color:var(--muted)}
.csf-showcase .ci-lines .ok {color:#85e8b0}
.csf-showcase .pass-pill {font:10px var(--font-mono);padding:2px 6px;border-radius:4px;color:#8ee6b6;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.2)}

/* 平台与规模横条 */
.csf-showcase .platform-strip {
  position:relative;z-index:2;max-width:1184px;margin:96px auto 0;display:grid;grid-template-columns:repeat(4,1fr);
  border-top:1px solid var(--line-soft);border-bottom:1px solid var(--line-soft);
  background:linear-gradient(180deg,rgba(255,255,255,.018),transparent);
}
.csf-showcase .p-stat {padding:22px 22px;text-align:left;border-right:1px solid var(--line-soft)}
.csf-showcase .p-stat:last-child {border-right:0}
.csf-showcase .p-top {font:560 24px var(--font-sans);letter-spacing:-.04em;color:var(--text);display:flex;align-items:baseline;gap:8px}
.csf-showcase .p-top small {font-size:12px;color:var(--accent-2);font-weight:510;letter-spacing:0}
.csf-showcase .p-label {margin-top:6px;font-size:13px;color:var(--text-2);font-weight:510}
.csf-showcase .p-sub {margin-top:3px;font-size:11.5px;color:var(--dim)}

/* ==========================================================================
   功能区通用布局
   ========================================================================== */
.csf-showcase .feature-sec {position:relative;padding:136px 0;scroll-margin-top:72px}
.csf-showcase .feature-sec::before {content:"";position:absolute;top:0;left:50%;transform:translateX(-50%);width:min(1184px,calc(100% - 64px));height:1px;background:linear-gradient(90deg,transparent,var(--line),transparent)}
.csf-showcase .feat-grid {display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:68px;align-items:center}
.csf-showcase .feat-grid.flip {grid-template-columns:minmax(0,7fr) minmax(0,5fr)}
.csf-showcase .feat-grid.flip .feat-copy {order:2}
.csf-showcase .feat-grid.flip .feat-visual {order:1}
.csf-showcase .kicker {display:inline-flex;align-items:center;gap:9px;font:12px var(--font-mono);color:var(--accent-2);letter-spacing:.05em;text-transform:uppercase}
.csf-showcase .kicker-ico {width:26px;height:26px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:rgba(113,112,255,.12);border:1px solid rgba(113,112,255,.24);color:#b6bfff}
.csf-showcase .kicker-ico .ic {width:14px;height:14px}
.csf-showcase .feat-title {margin:18px 0;font-size:clamp(30px,3.7vw,46px);font-weight:540;line-height:1.14;letter-spacing:-.038em;color:var(--text)}
.csf-showcase .grad-word {background:linear-gradient(115deg,#f7f8f8 15%,#b3bcff 62%,#7170ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.csf-showcase .feat-desc {margin-bottom:24px;font-size:15.5px;line-height:1.78;color:var(--muted);letter-spacing:-.008em}
.csf-showcase .benefit-list {list-style:none;display:flex;flex-direction:column;gap:14px;margin-bottom:28px}
.csf-showcase .benefit-list li {display:flex;align-items:flex-start;gap:11px;font-size:14px;color:var(--text-2);line-height:1.55}
.csf-showcase .b-ico {width:24px;height:24px;flex:none;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.04);border:1px solid var(--line);color:#b3bdff;margin-top:1px}
.csf-showcase .b-ico .ic {width:13px;height:13px}
.csf-showcase .benefit-list small {display:block;margin-top:2px;font-size:12px;color:var(--muted);font-weight:400}
.csf-showcase .seg-tabs {display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid var(--line);flex-wrap:wrap}
.csf-showcase .seg-btn {border:0;background:transparent;color:var(--muted);font-size:12px;font-weight:510;padding:6px 11px;border-radius:5px;transition:all .2s;white-space:nowrap}
.csf-showcase .seg-btn:hover {color:var(--text-2)}
.csf-showcase .seg-btn.active {background:rgba(113,112,255,.17);color:#e8ebff;box-shadow:inset 0 0 0 1px rgba(113,112,255,.3)}
.csf-showcase .stage-card {
  position:relative;border-radius:14px;overflow:hidden;
  background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.016));
  border:1px solid rgba(255,255,255,.1);
  box-shadow:0 0 0 1px rgba(0,0,0,.45),0 28px 70px -28px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.06);
}
.csf-showcase .sc-bar {min-height:46px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line-soft);background:rgba(255,255,255,.018)}
.csf-showcase .sc-bar-l {display:flex;align-items:center;gap:11px;min-width:0}
.csf-showcase .sc-title {font:11px var(--font-mono);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csf-showcase .replay-btn {display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:5px;border:1px solid var(--line-soft);background:rgba(255,255,255,.03);color:var(--muted);font-size:11px;transition:all .2s}
.csf-showcase .replay-btn:hover {color:var(--text);background:rgba(255,255,255,.07);border-color:var(--line)}
.csf-showcase .replay-btn .ic {width:12px;height:12px}
.csf-showcase .sc-note {padding:10px 16px;border-top:1px solid var(--line-soft);font:10.5px var(--font-mono);color:var(--dim);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}

/* ==========================================================================
   功能 1：智能回复（滚动触发的流式对话 + 可视化讲解 + 可交互变式题）
   ========================================================================== */
.csf-showcase .chat-tabs {margin-bottom:18px}
.csf-showcase .chat-body {height:486px;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:11px;scroll-behavior:smooth;scrollbar-width:thin;scrollbar-color:#2b2c34 transparent;position:relative}
.csf-showcase .chat-item {transition:opacity .55s var(--ease),transform .55s var(--ease),max-height .5s var(--ease)}
html.js .csf-showcase .chat-item.pre {opacity:0;transform:translateY(16px) scale(.985);max-height:0;margin-bottom:-11px;overflow:hidden;pointer-events:none}
.csf-showcase .ctx-tags {align-self:flex-start;display:flex;flex-wrap:wrap;gap:6px}
.csf-showcase .ctx-tag {font:10.5px var(--font-mono);padding:3px 7px;border-radius:5px;color:#b7bfff;background:rgba(113,112,255,.08);border:1px solid rgba(113,112,255,.2)}
.csf-showcase .msg-user {align-self:flex-end;max-width:84%;padding:11px 15px;border-radius:14px 14px 4px 14px;background:linear-gradient(135deg,#5e6ad2,#7170ff);color:#fff;font-size:13.5px;line-height:1.6;box-shadow:0 10px 26px -12px rgba(94,106,210,.7)}
.csf-showcase .typing-bubble {align-self:flex-start;display:inline-flex;align-items:center;gap:5px;padding:13px 16px;border-radius:4px 14px 14px 14px;background:rgba(255,255,255,.04);border:1px solid var(--line)}
.csf-showcase .typing-bubble i {width:6px;height:6px;border-radius:50%;background:var(--muted);animation:typingDot 1.2s infinite}
.csf-showcase .typing-bubble i:nth-child(2) {animation-delay:.18s}.csf-showcase .typing-bubble i:nth-child(3) {animation-delay:.36s}
.csf-showcase .msg-ai {align-self:flex-start;width:min(95%,540px);padding:13px 15px;border-radius:4px 14px 14px 14px;background:rgba(255,255,255,.035);border:1px solid var(--line);color:var(--text-2);font-size:13px;line-height:1.68}
.csf-showcase .ai-meta {display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;font-size:11px;color:var(--muted)}
.csf-showcase .ai-meta b {color:var(--text);font-weight:560;display:inline-flex;align-items:center;gap:6px}
.csf-showcase .ai-meta b::before {content:"";width:6px;height:6px;border-radius:2px;background:var(--accent);box-shadow:0 0 10px rgba(113,112,255,.8)}
.csf-showcase .ai-meta span {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .stream-text {white-space:pre-wrap;word-break:break-word}
.csf-showcase .stream-text.typing::after {content:"";display:inline-block;width:6px;height:13px;background:var(--accent-2);vertical-align:-2px;margin-left:2px;border-radius:1px;animation:caretBlink 1s infinite}
.csf-showcase .chat-diagram {margin-top:12px;padding:12px;border-radius:10px;background:rgba(0,0,0,.26);border:1px solid var(--line-soft);transition:opacity .5s var(--ease),transform .5s var(--ease)}
html.js .csf-showcase .chat-diagram.part-hidden {opacity:0;transform:translateY(10px)}
.csf-showcase .q-group-label {width:50%;font-size:10.5px;color:#bfc7ff;text-align:center;border-top:1px solid rgba(130,143,255,.5);padding-top:4px;margin-bottom:6px;font-family:var(--font-mono)}
.csf-showcase .q-cells {display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.csf-showcase .q-cell {position:relative;height:40px;border-radius:5px;border:1px dashed rgba(255,255,255,.18);background:rgba(255,255,255,.02);overflow:hidden;display:flex;align-items:center;justify-content:center;font:12px var(--font-mono);color:var(--muted)}
.csf-showcase .q-cell::before {content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(113,112,255,.85),rgba(94,106,210,.7));transform:scaleX(0);transform-origin:left center;transition:transform .55s var(--ease)}
.csf-showcase .q-cell.filled {border-style:solid;border-color:rgba(130,143,255,.45);color:#fff}
.csf-showcase .q-cell.on::before {transform:scaleX(1)}
.csf-showcase .q-cell span {position:relative;z-index:1;transition:opacity .3s}
.csf-showcase .q-cell:not(.filled) span {opacity:.7}
.csf-showcase .q-formula {margin-top:10px;display:flex;align-items:center;justify-content:center;gap:9px;font:13px var(--font-mono);color:var(--text-2)}
.csf-showcase .q-formula b {padding:3px 9px;border-radius:5px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.3);color:#92f0bc;font-weight:510}
.csf-showcase .chat-actions {display:flex;flex-wrap:wrap;gap:7px;margin-top:11px;transition:opacity .45s,transform .45s}
html.js .csf-showcase .chat-actions.part-hidden {opacity:0;transform:translateY(8px)}
.csf-showcase .chip-btn {display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:6px;border:1px solid rgba(113,112,255,.25);background:rgba(113,112,255,.08);color:#d3d9ff;font-size:11.5px;font-weight:510;transition:all .2s}
.csf-showcase .chip-btn:hover {background:rgba(113,112,255,.18);border-color:rgba(130,143,255,.45)}
.csf-showcase .chip-btn .ic {width:12px;height:12px}
.csf-showcase .mini-quiz {margin-top:10px;padding:10px 11px;border-radius:8px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft)}
.csf-showcase .mini-quiz-q {font-size:12.5px;color:var(--text);font-weight:510;margin-bottom:8px}
.csf-showcase .mini-quiz-opts {display:flex;flex-wrap:wrap;gap:6px}
.csf-showcase .mini-quiz-fb {margin-top:7px;font-size:11.5px;color:var(--muted);min-height:16px}
.csf-showcase .mini-quiz-fb.ok {color:#8ee6b6}.csf-showcase .mini-quiz-fb.no {color:#ff9fa2}
.csf-showcase .tts-route {margin-top:10px;padding:10px 11px;border-radius:8px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft);display:flex;flex-direction:column;gap:6px}
.csf-showcase .tier-row {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:6px;border:1px solid var(--line-soft);font-size:11.5px;color:var(--muted);transition:all .35s}
.csf-showcase .tier-row.active {border-color:rgba(113,112,255,.4);background:rgba(113,112,255,.1);color:var(--text)}
.csf-showcase .tier-row span:last-child {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .tier-row.active span:last-child {color:#aeb8ff}
.csf-showcase .phon-grid {display:grid;grid-template-columns:1fr 1fr;gap:8px}
.csf-showcase .phon-card {padding:8px 10px;border-radius:7px;background:rgba(255,255,255,.03);border:1px solid var(--line-soft)}
.csf-showcase .phon-card b {display:block;font:13px var(--font-mono);color:var(--text)}
.csf-showcase .phon-card span {font-size:11px;color:var(--muted)}
.csf-showcase .phon-card.ok b {color:#9eeebf}
.csf-showcase .force-wrap svg {width:100%;height:auto}

/* 聊天区底部状态栏 */
.csf-showcase .chat-foot {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-top:1px solid var(--line-soft);background:rgba(255,255,255,.014);font:10.5px var(--font-mono);color:var(--dim)}
.csf-showcase .step-dots {display:flex;align-items:center;gap:6px}
.csf-showcase .step-dots i {width:14px;height:3px;border-radius:2px;background:rgba(255,255,255,.1);transition:background .3s,width .3s}
.csf-showcase .step-dots i.on {background:var(--accent);width:24px}

/* ==========================================================================
   功能 2：文档 / 教材分析（扫描光束 + SVG 连接绘制 + 出版社 bookId 解析）
   ========================================================================== */
.csf-showcase .doc-pipeline {display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.csf-showcase .pipe-step {display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border-radius:5px;font:10px var(--font-mono);color:var(--dim);background:rgba(255,255,255,.02);border:1px solid var(--line-soft);transition:all .4s}
.csf-showcase .pipe-step .ic {width:11px;height:11px}
.csf-showcase .pipe-step.on {color:#c9d1ff;background:rgba(113,112,255,.12);border-color:rgba(113,112,255,.28)}
.csf-showcase .pipe-step.done {color:#8ee6b6;background:rgba(16,185,129,.08);border-color:rgba(16,185,129,.2)}
.csf-showcase .pipe-arrow {color:var(--dim);font-size:10px}
.csf-showcase .doc-body {position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:40px;padding:20px;min-height:468px}
.csf-showcase .doc-wires {position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible}
.csf-showcase .doc-wires path {fill:none;stroke:rgba(130,143,255,.55);stroke-width:1.4;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1s var(--ease)}
.csf-showcase .doc-wires path.draw {stroke-dashoffset:0}
.csf-showcase .doc-wires circle {fill:#9ba6ff;opacity:0;transition:opacity .4s}
.csf-showcase .doc-wires circle.show {opacity:.85}
.csf-showcase .doc-paper {position:relative;z-index:1;padding:14px;border-radius:10px;background:#0d0e12;border:1px solid var(--line);overflow:hidden}
.csf-showcase .paper-head {display:flex;align-items:center;justify-content:space-between;gap:8px;font:10.5px var(--font-mono);color:var(--muted);padding-bottom:10px;border-bottom:1px solid var(--line-soft)}
.csf-showcase .paper-head span {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csf-showcase .paper-head span:last-child {flex:none;color:var(--text-2)}
.csf-showcase .doc-scan {position:absolute;left:0;right:0;top:-70px;height:64px;pointer-events:none;opacity:0;z-index:4;background:linear-gradient(180deg,transparent,rgba(113,112,255,.13) 65%,rgba(130,143,255,.75));border-bottom:1.5px solid #a4b0ff;box-shadow:0 6px 24px rgba(113,112,255,.25)}
.csf-showcase .doc-shell.scanning .doc-scan {animation:scanSweep 2.2s cubic-bezier(.42,0,.28,1) forwards}
.csf-showcase .src-block {padding:9px 10px;margin-top:8px;border-radius:7px;border:1px solid transparent;background:rgba(255,255,255,.016);transition:background .4s,border-color .4s,transform .4s var(--ease)}
.csf-showcase .src-block.lit {background:rgba(113,112,255,.085);border-color:rgba(113,112,255,.28);transform:translateX(3px)}
.csf-showcase .src-k {display:flex;align-items:center;justify-content:space-between;font:10.5px var(--font-mono);color:#a9b4ff;margin-bottom:3px}
.csf-showcase .src-k span:last-child {font-size:9.5px;color:var(--dim)}
.csf-showcase .src-v {font-size:12px;color:var(--text-2);line-height:1.5;word-break:break-word}
.csf-showcase .extract-col {position:relative;z-index:3;display:flex;flex-direction:column;gap:9px;justify-content:center}
.csf-showcase .ext-card {padding:11px 12px;border-radius:9px;background:rgba(15,16,19,.94);border:1px solid var(--line);transition:opacity .6s var(--ease),transform .6s var(--ease),border-color .4s}
html.js .csf-showcase .ext-card {opacity:0;transform:translateX(20px) scale(.98)}
html.js .csf-showcase .ext-card.on {opacity:1;transform:none}
.csf-showcase .ext-head {display:flex;align-items:center;justify-content:space-between;font:10.5px var(--font-mono);color:var(--muted)}
.csf-showcase .ext-head .ext-check {color:var(--emerald);opacity:0;transition:opacity .3s}
.csf-showcase .ext-card.on .ext-check {opacity:1}
.csf-showcase .ks-grid {display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}
.csf-showcase .ks-item {padding:6px 8px;border-radius:5px;background:rgba(255,255,255,.028);border:1px solid var(--line-soft)}
.csf-showcase .ks-item small {display:block;font-size:9.5px;color:var(--dim)}
.csf-showcase .ks-item span {font-size:11.5px;color:var(--text-2);font-weight:510}
.csf-showcase .bid-parts {display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:8px;font:11.5px var(--font-mono)}
.csf-showcase .bid-seg {padding:3px 7px;border-radius:4px;background:rgba(255,255,255,.045);border:1px solid var(--line);color:var(--text-2);transition:all .35s}
.csf-showcase .bid-seg.ns {background:rgba(113,112,255,.15);border-color:rgba(113,112,255,.34);color:#cfd6ff}
.csf-showcase .bid-seg.off {display:none}
.csf-showcase .bid-plus {color:var(--dim)}
.csf-showcase .bid-note {margin-top:6px;font-size:10.5px;color:var(--dim)}
.csf-showcase .meta-line {margin-top:7px;font:11px/1.65 var(--font-mono);color:var(--muted);white-space:pre-line;word-break:normal}
.csf-showcase .meta-line b {color:#c9d1ff;font-weight:400}
.csf-showcase .audio-row {display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:7px}
.csf-showcase .mini-eq {display:flex;align-items:center;gap:2px;height:20px}
.csf-showcase .mini-eq i {width:3px;border-radius:2px;background:#8f9bff;opacity:.7}
.csf-showcase .hash-txt {font:9.5px var(--font-mono);color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
.csf-showcase .doc-stats {display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line-soft);background:rgba(255,255,255,.015)}
.csf-showcase .d-stat {padding:12px 16px;border-right:1px solid var(--line-soft)}
.csf-showcase .d-stat:last-child {border-right:0}
.csf-showcase .d-stat b {display:block;font:560 19px var(--font-sans);letter-spacing:-.03em;color:var(--text);font-variant-numeric:tabular-nums}
.csf-showcase .d-stat span {font-size:10.5px;color:var(--muted)}
.csf-showcase .pub-note {margin-top:12px;font-size:12px;color:var(--dim);line-height:1.6}

/* ==========================================================================
   功能 3：代码审查（逐字打字机 + 语法高亮 + 行内展开标注 + 审查流水线）
   ========================================================================== */
.csf-showcase .code-shell {margin-top:48px}
.csf-showcase .code-toolbar {min-height:52px;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid var(--line-soft);background:rgba(255,255,255,.018)}
.csf-showcase .file-tabs {display:flex;align-items:center;gap:4px;overflow-x:auto;max-width:100%;scrollbar-width:none}
.csf-showcase .file-tabs::-webkit-scrollbar {display:none}
.csf-showcase .file-tab {display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--muted);font:11.5px var(--font-mono);white-space:nowrap;transition:all .2s}
.csf-showcase .file-tab:hover {color:var(--text-2);background:rgba(255,255,255,.03)}
.csf-showcase .file-tab.active {color:var(--text);background:rgba(255,255,255,.055);border-color:var(--line)}
.csf-showcase .ts-tag {display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:3px;background:rgba(113,112,255,.2);color:#c8d0ff;font:700 9px var(--font-mono)}
.csf-showcase .code-ctrls {display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.csf-showcase .type-status {display:inline-flex;align-items:center;gap:6px;font:10.5px var(--font-mono);color:var(--muted);padding-right:4px}
.csf-showcase .type-status::before {content:"";width:6px;height:6px;border-radius:50%;background:var(--amber)}
.csf-showcase .type-status.done {color:#8ee6b6}.csf-showcase .type-status.done::before {background:var(--emerald)}
.csf-showcase .type-progress {height:2px;background:rgba(255,255,255,.035)}
.csf-showcase .type-progress i {display:block;height:100%;width:0;background:linear-gradient(90deg,var(--brand),var(--accent-2));box-shadow:0 0 10px rgba(113,112,255,.7)}
.csf-showcase .code-layout {display:grid;grid-template-columns:minmax(0,1fr) 292px}
.csf-showcase .code-pane {height:540px;overflow:auto;padding:16px 0 28px;font:12.5px/23px var(--font-mono);scrollbar-width:thin;scrollbar-color:#2b2c34 transparent;scroll-behavior:smooth}
.csf-showcase .code-pane::-webkit-scrollbar {width:8px;height:8px}
.csf-showcase .code-pane::-webkit-scrollbar-thumb {background:#26272e;border-radius:4px}
.csf-showcase .cl {position:relative;display:grid;grid-template-columns:44px minmax(max-content,1fr);padding-right:22px;min-height:23px;transition:background .35s}
.csf-showcase .cl.flash {background:rgba(113,112,255,.13)}
.csf-showcase .cl-num {text-align:right;padding-right:13px;color:var(--dim);user-select:none;font-size:11px;opacity:.8}
.csf-showcase .cl-code {white-space:pre;color:var(--text-2);min-width:0}
.csf-showcase .tok-k {color:#c4b5fd}.csf-showcase .tok-f {color:#8ea1ff}.csf-showcase .tok-s {color:#8ad8ab}.csf-showcase .tok-n {color:#e6be78}.csf-showcase .tok-c {color:#62666d;font-style:italic}.csf-showcase .tok-t {color:#7fd1d8}.csf-showcase .tok-p {color:#a3a7b2}
.csf-showcase .inline-hl {border-radius:3px;transition:background .4s,box-shadow .4s}
.csf-showcase .inline-hl.lit {background:rgba(113,112,255,.18);box-shadow:0 1px 0 rgba(130,143,255,.75);cursor:pointer}
.csf-showcase .line-flag {display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;margin-left:8px;padding:0 4px;border-radius:4px;border:1px solid rgba(130,143,255,.4);background:rgba(113,112,255,.2);color:#d9deff;font:10px/1 var(--font-sans);vertical-align:3px;opacity:0;transform:scale(.6);transition:all .35s var(--ease)}
.csf-showcase .line-flag.show {opacity:1;transform:scale(1)}
.csf-showcase .type-caret {display:inline-block;width:7px;height:15px;vertical-align:-2px;background:var(--accent-2);box-shadow:0 0 12px rgba(130,143,255,.85);border-radius:1px;animation:caretBlink 1s steps(2,start) infinite}
.csf-showcase .inline-note {max-height:0;margin:0 16px 0 44px;padding:0 12px;overflow:hidden;opacity:0;transform:translateY(-6px);border-radius:8px;border:1px solid transparent;background:rgba(113,112,255,.065);font-family:var(--font-sans);transition:max-height .5s var(--ease),opacity .4s,transform .5s var(--ease),padding .45s var(--ease),margin .45s var(--ease),border-color .3s}
.csf-showcase .inline-note.on {max-height:250px;margin:3px 16px 9px 44px;padding:10px 12px;opacity:1;transform:none;border-color:rgba(113,112,255,.24)}
.csf-showcase .inline-note.pulse {border-color:rgba(130,143,255,.85);box-shadow:0 0 0 3px rgba(113,112,255,.18)}
.csf-showcase .note-top {display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:5px;font-size:10.5px}
.csf-showcase .note-badge {padding:2px 6px;border-radius:4px;background:rgba(113,112,255,.2);color:#d4daff;font-weight:510}
.csf-showcase .note-sev {color:#9ee9be}.csf-showcase .note-sev.warn {color:#e8c882}
.csf-showcase .note-loc {margin-left:auto;font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .note-body {font-size:12px;line-height:1.62;color:var(--text-2)}
.csf-showcase .note-diff {margin-top:7px;padding:6px 9px;border-radius:5px;background:rgba(0,0,0,.3);font:11px/1.65 var(--font-mono);white-space:pre-wrap;word-break:break-word}
.csf-showcase .note-diff .del {display:block;color:#e89095}.csf-showcase .note-diff .add {display:block;color:#85e6ae}
.csf-showcase .code-inspector {border-left:1px solid var(--line-soft);background:rgba(255,255,255,.012);padding:18px 16px;display:flex;flex-direction:column;gap:18px}
.csf-showcase .insp-title {font:10.5px var(--font-mono);color:var(--dim);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}
.csf-showcase .insp-stats {display:grid;grid-template-columns:1fr 1fr;gap:8px}
.csf-showcase .insp-stat {padding:10px;border-radius:8px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft)}
.csf-showcase .insp-stat b {display:block;font:560 21px var(--font-sans);letter-spacing:-.03em;color:var(--text)}
.csf-showcase .insp-stat b.green {color:#8ee6b6}
.csf-showcase .insp-stat span {font-size:10.5px;color:var(--muted)}
.csf-showcase .note-jump-list {display:flex;flex-direction:column;gap:7px}
.csf-showcase .note-jump {display:flex;align-items:flex-start;gap:9px;width:100%;text-align:left;padding:9px 10px;border-radius:8px;background:rgba(255,255,255,.02);border:1px solid var(--line-soft);transition:all .2s}
.csf-showcase .note-jump:hover {background:rgba(113,112,255,.08);border-color:rgba(113,112,255,.3)}
.csf-showcase .nj-num {width:19px;height:19px;border-radius:5px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:rgba(113,112,255,.18);color:#cfd6ff;font-size:10px;font-weight:560}
.csf-showcase .nj-txt {font-size:11.5px;color:var(--text-2);line-height:1.4}
.csf-showcase .nj-txt small {display:block;margin-top:2px;font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .gate-list {display:flex;flex-direction:column;gap:9px}
.csf-showcase .gate-item {display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--muted);transition:color .3s}
.csf-showcase .gate-item .g-check {width:16px;height:16px;border-radius:50%;border:1px solid rgba(255,255,255,.16);display:inline-flex;align-items:center;justify-content:center;flex:none;transition:all .35s}
.csf-showcase .gate-item .g-check svg {width:10px;height:10px;opacity:0;transform:scale(.5);transition:all .3s}
.csf-showcase .gate-item.done {color:var(--text-2)}
.csf-showcase .gate-item.done .g-check {background:rgba(16,185,129,.16);border-color:rgba(16,185,129,.45);color:#8ee6b6}
.csf-showcase .gate-item.done .g-check svg {opacity:1;transform:scale(1)}
.csf-showcase .review-footer {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:11px 16px;border-top:1px solid var(--line-soft);font:11px var(--font-mono);color:var(--dim);background:rgba(255,255,255,.014)}

/* ==========================================================================
   功能 4：团队洞察仪表盘（数字滚动 + SVG 路径绘制 + 隐私护栏）
   ========================================================================== */
.csf-showcase .dash-top {padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--line-soft);background:rgba(255,255,255,.018)}
.csf-showcase .dash-title-group {display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.csf-showcase .dash-title {font-size:14px;font-weight:560;color:var(--text);letter-spacing:-.015em}
.csf-showcase .class-code {display:inline-flex;align-items:center;gap:7px;padding:4px 9px;border-radius:6px;background:rgba(255,255,255,.03);border:1px solid var(--line);font:11px var(--font-mono);color:var(--muted)}
.csf-showcase .class-code b {color:var(--text-2);font-weight:400;letter-spacing:.08em}
.csf-showcase .class-code button {border:0;background:transparent;color:var(--dim);font-size:10.5px;padding:0 2px}
.csf-showcase .class-code button:hover {color:var(--text)}
.csf-showcase .dash-controls {display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.csf-showcase .demo-tag {font-size:10.5px;color:var(--muted);padding:3px 7px;border-radius:4px;background:rgba(255,255,255,.035);border:1px solid var(--line-soft)}
.csf-showcase .sync-tag {display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#93e8b9}
.csf-showcase .sync-tag::before {content:"";width:6px;height:6px;border-radius:50%;background:var(--emerald);box-shadow:0 0 8px rgba(16,185,129,.6)}
.csf-showcase .kpi-grid {display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:16px 16px 0}
.csf-showcase .kpi {padding:15px 16px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft);position:relative;overflow:hidden;transition:border-color .25s,background .25s}
.csf-showcase .kpi:hover {border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.04)}
.csf-showcase .kpi-label {display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted)}
.csf-showcase .kpi-label .ic {width:14px;height:14px;color:var(--dim)}
.csf-showcase .kpi-val-row {margin-top:9px;display:flex;align-items:baseline;gap:6px}
.csf-showcase .kpi-num {font-size:30px;font-weight:560;letter-spacing:-.04em;color:var(--text);font-variant-numeric:tabular-nums;line-height:1.1}
.csf-showcase .kpi-unit {font-size:12px;color:var(--muted)}
.csf-showcase .kpi-bottom {margin-top:11px;display:flex;align-items:flex-end;justify-content:space-between;gap:8px}
.csf-showcase .kpi-delta {font-size:11px;color:#8ee6b6}
.csf-showcase .kpi-delta small {color:var(--dim);margin-left:4px}
.csf-showcase .mini-bars {display:flex;align-items:flex-end;gap:2px;height:24px;width:62px}
.csf-showcase .mini-bars i {flex:1;border-radius:2px 2px 0 0;background:linear-gradient(180deg,var(--accent),rgba(94,106,210,.22));transform:scaleY(0);transform-origin:bottom center;transition:transform .85s var(--ease);transition-delay:var(--bd,0s)}
.csf-showcase .dash-animated .mini-bars i {transform:scaleY(1)}
.csf-showcase .dash-main {display:grid;grid-template-columns:minmax(0,8fr) minmax(0,4fr);gap:12px;padding:12px 16px 16px}
.csf-showcase .chart-card {border-radius:10px;background:rgba(255,255,255,.018);border:1px solid var(--line-soft);padding:16px;min-width:0}
.csf-showcase .chart-head {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.csf-showcase .chart-title {font-size:13px;font-weight:560;color:var(--text)}
.csf-showcase .legend {display:flex;align-items:center;gap:14px;font-size:11px;color:var(--muted)}
.csf-showcase .legend span {display:inline-flex;align-items:center;gap:6px}
.csf-showcase .legend i {width:12px;height:2px;border-radius:2px;background:var(--accent);display:inline-block}
.csf-showcase .legend i.base {height:0;border-top:2px dashed var(--dim);background:none}
.csf-showcase .chart-wrap {position:relative;margin-top:12px;width:100%;border-radius:6px}
.csf-showcase .chart-wrap:focus-visible {outline:1px solid rgba(130,143,255,.5);outline-offset:4px}
.csf-showcase .chart-svg {width:100%;height:auto;display:block;overflow:visible}
.csf-showcase .chart-svg .axis-text {font:11px var(--font-mono);fill:var(--dim)}
.csf-showcase .chart-tip {position:absolute;left:0;top:0;pointer-events:none;opacity:0;transform:translate(-50%,-100%);padding:8px 10px;border-radius:8px;background:rgba(23,24,28,.97);border:1px solid rgba(255,255,255,.13);box-shadow:0 12px 30px rgba(0,0,0,.55);font-size:11px;color:var(--text-2);white-space:nowrap;transition:opacity .15s;z-index:5}
.csf-showcase .chart-tip.show {opacity:1}
.csf-showcase .chart-tip b {color:var(--text);font-size:13px;font-weight:560}
.csf-showcase .chart-tip small {display:block;color:var(--dim);margin-top:2px;font-family:var(--font-mono)}
.csf-showcase .chart-foot {margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:10.5px;color:var(--dim)}
.csf-showcase .chart-foot button {border:1px solid var(--line-soft);background:rgba(255,255,255,.03);color:var(--text-2);padding:3px 8px;border-radius:5px;font-size:10.5px}
.csf-showcase .chart-foot button:hover {background:rgba(255,255,255,.07)}
.csf-showcase .privacy-card {border-radius:10px;background:rgba(255,255,255,.018);border:1px solid var(--line-soft);padding:18px;display:flex;flex-direction:column}
.csf-showcase .privacy-top {display:flex;align-items:center;gap:14px;padding-bottom:14px}
.csf-showcase .ring-wrap {position:relative;width:88px;height:88px;flex:none}
.csf-showcase .ring-svg {width:88px;height:88px;transform:rotate(-90deg)}
.csf-showcase .ring-track {fill:none;stroke:rgba(255,255,255,.06);stroke-width:7}
.csf-showcase .ring-bar {fill:none;stroke:var(--accent);stroke-width:7;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset 1.7s var(--ease)}
.csf-showcase .ring-label {position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.csf-showcase .ring-label b {font-size:17px;font-weight:560;letter-spacing:-.03em;color:var(--text)}
.csf-showcase .ring-label span {font:8px var(--font-mono);color:var(--dim)}
.csf-showcase .privacy-title h4 {font-size:14px;font-weight:560;color:var(--text);letter-spacing:-.015em}
.csf-showcase .privacy-title p {font-size:11.5px;color:var(--muted);margin-top:3px;line-height:1.5}
.csf-showcase .p-check {display:flex;align-items:flex-start;gap:9px;padding:10px 0;border-top:1px solid var(--line-soft)}
.csf-showcase .p-check .ic {width:14px;height:14px;color:#8ee6b6;margin-top:2px}
.csf-showcase .p-check b {display:block;font-size:12px;font-weight:510;color:var(--text-2)}
.csf-showcase .p-check small {display:block;font-size:10.5px;color:var(--dim);margin-top:2px;line-height:1.45}
.csf-showcase .cf-box {margin-top:auto;padding:10px 11px;border-radius:8px;background:rgba(113,112,255,.06);border:1px solid rgba(113,112,255,.18)}
.csf-showcase .cf-box-top {display:flex;align-items:center;justify-content:space-between;font:10px var(--font-mono);color:#cbd2ff}
.csf-showcase .cf-box small {display:block;margin-top:5px;font-size:10px;color:var(--muted);font-family:var(--font-mono)}

/* ==========================================================================
   结尾 CTA、下载矩阵与页脚
   ========================================================================== */
.csf-showcase .cta-section {position:relative;padding:124px 0 92px;text-align:center;overflow:hidden;scroll-margin-top:72px}
.csf-showcase .cta-section::before {content:"";position:absolute;left:50%;bottom:-220px;transform:translateX(-50%);width:1100px;height:480px;border-radius:50%;background:radial-gradient(circle,rgba(94,106,210,.22),transparent 68%);pointer-events:none}
.csf-showcase .cta-section::after {content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(1000px,90vw);height:1px;background:linear-gradient(90deg,transparent,rgba(130,143,255,.6),transparent);box-shadow:0 0 24px rgba(113,112,255,.5)}
.csf-showcase .cta-kicker {font:11px var(--font-mono);color:var(--accent-2);letter-spacing:.1em;text-transform:uppercase}
.csf-showcase .cta-h2 {position:relative;margin:16px auto 18px;max-width:820px;font-size:clamp(32px,5vw,58px);font-weight:550;line-height:1.12;letter-spacing:-.042em}
.csf-showcase .cta-sub {position:relative;max-width:620px;margin:0 auto;color:var(--muted);font-size:16px;line-height:1.7}
.csf-showcase .cta-btns {position:relative;margin-top:30px;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px}
.csf-showcase .dl-matrix {position:relative;max-width:1080px;margin:56px auto 0;display:grid;grid-template-columns:repeat(4,1fr);gap:12px;text-align:left}
.csf-showcase .dl-card {padding:16px;border-radius:10px;background:rgba(255,255,255,.022);border:1px solid var(--line-soft);transition:all .25s}
.csf-showcase .dl-card:hover {background:rgba(255,255,255,.04);border-color:rgba(130,143,255,.3);transform:translateY(-3px)}
.csf-showcase .dl-top {display:flex;align-items:center;justify-content:space-between;color:#b9c3ff;margin-bottom:12px}
.csf-showcase .dl-top .ic {width:18px;height:18px}
.csf-showcase .dl-card h3 {font-size:14px;font-weight:560;color:var(--text);letter-spacing:-.015em}
.csf-showcase .dl-card p {margin-top:5px;font-size:11.5px;color:var(--muted);line-height:1.6}
.csf-showcase .dl-meta {margin-top:10px;font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .site-footer {border-top:1px solid var(--line-soft);padding:34px 0 42px;background:var(--bg-deep)}
.csf-showcase .footer-inner {display:flex;align-items:flex-start;justify-content:space-between;gap:24px;flex-wrap:wrap}
.csf-showcase .footer-links {display:flex;align-items:center;flex-wrap:wrap;gap:18px;font-size:12.5px;color:var(--muted)}
.csf-showcase .footer-links a:hover {color:var(--text)}
.csf-showcase .footer-bottom {margin-top:20px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:11px;color:var(--dim);line-height:1.6}

/* 动态开关（用户手动暂停装饰动画） */
body.motion-paused .csf-showcase .float-ui, body.motion-paused .csf-showcase .title-cn, body.motion-paused .csf-showcase .pulse-dot, body.motion-paused .csf-showcase .eq i, body.motion-paused .csf-showcase .typing-bubble i {animation-play-state:paused!important}
body.motion-paused .csf-showcase .hero-mockup {transition:none}

/* 关键帧 */
@keyframes floatY{
  0%,100%{transform:translate3d(0,var(--par,0px),0)}
  50%{transform:translate3d(0,calc(var(--par,0px) - 11px),0)}
}
@keyframes pulseDot{0%{box-shadow:0 0 0 0 rgba(16,185,129,.45)}70%{box-shadow:0 0 0 7px rgba(16,185,129,0)}100%{box-shadow:0 0 0 0 rgba(16,185,129,0)}}
@keyframes sheen{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes eqBounce{0%,100%{transform:scaleY(.28)}50%{transform:scaleY(1)}}
@keyframes typingDot{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-4px);opacity:1}}
@keyframes caretBlink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes scanSweep{0%{top:-14%;opacity:0}8%{opacity:1}86%{opacity:1}100%{top:104%;opacity:0}}

/* ==========================================================================
   响应式适配
   ========================================================================== */
@media(max-width:1280px){
  .csf-showcase .section-rail {display:none}
  .csf-showcase .fa-sync {right:-20px;top:-66px}
  .csf-showcase .fa-offline {left:-20px}
  .csf-showcase .fa-ci {right:-20px;bottom:-28px}
}
@media(max-width:1100px){
  .csf-showcase .nav-links {display:none}
  .csf-showcase .menu-toggle {display:inline-flex}
  .csf-showcase .brand-sub {display:none}
  .csf-showcase .feat-grid, .csf-showcase .feat-grid.flip {grid-template-columns:1fr;gap:38px}
  .csf-showcase .feat-grid.flip .feat-copy {order:1}
  .csf-showcase .feat-grid.flip .feat-visual {order:2}
  .csf-showcase .feat-copy {max-width:680px}
  .csf-showcase .float-layer {position:static;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
  .csf-showcase .float-anchor, .csf-showcase .fa-sync, .csf-showcase .fa-offline, .csf-showcase .fa-ci {position:static;width:auto}
  .csf-showcase .float-ui {height:100%}
  .csf-showcase .app-grid {grid-template-columns:182px minmax(0,1fr)}
  .csf-showcase .app-ai {display:none}
  .csf-showcase .code-layout {grid-template-columns:1fr}
  .csf-showcase .code-inspector {border-left:0;border-top:1px solid var(--line-soft);display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
  .csf-showcase .insp-sec-insp {grid-column:1 / -1}
  .csf-showcase .code-pane {height:500px}
  .csf-showcase .dash-main {grid-template-columns:1fr}
  .csf-showcase .dl-matrix {grid-template-columns:repeat(2,1fr)}
}
@media(max-width:820px){
  .csf-showcase .doc-body {grid-template-columns:1fr;gap:16px}
  .csf-showcase .doc-wires {display:none}
  .csf-showcase .kpi-grid {grid-template-columns:repeat(2,1fr)}
  .csf-showcase .platform-strip {grid-template-columns:repeat(2,1fr)}
  .csf-showcase .p-stat:nth-child(2) {border-right:0}
  .csf-showcase .p-stat:nth-child(1), .csf-showcase .p-stat:nth-child(2) {border-bottom:1px solid var(--line-soft)}
  .csf-showcase .code-inspector {grid-template-columns:1fr}
  .csf-showcase .insp-sec-insp {grid-column:auto}
}
@media(max-width:640px){
  .csf-showcase .wrap {width:calc(100% - 32px)}
  .csf-showcase .feature-sec::before {width:calc(100% - 32px)}
  .csf-showcase .nav-inner {width:calc(100% - 24px);gap:10px}
  .csf-showcase .nav-actions .nav-star {display:none}
  .csf-showcase .hero {padding:124px 0 72px}
  .csf-showcase .hero-title {letter-spacing:-.045em}
  .csf-showcase .hero-ctas .btn {min-height:42px;padding:0 15px;font-size:13.5px}
  .csf-showcase .repo-clone {font-size:10.5px;padding-left:10px}
  .csf-showcase .hero-stage {width:100%;margin-top:44px}
  .csf-showcase .win-addr {font-size:9.5px;padding:3px 8px;max-width:64%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .csf-showcase .win-status {display:none}
  .csf-showcase .app-grid {grid-template-columns:1fr;min-height:0}
  .csf-showcase .app-side {flex-direction:row;align-items:center;overflow-x:auto;padding:9px 10px;border-right:0;border-bottom:1px solid var(--line-soft);scrollbar-width:none}
  .csf-showcase .side-head, .csf-showcase .side-label, .csf-showcase .stage-chips, .csf-showcase .side-offline, .csf-showcase .side-item.hide-m {display:none}
  .csf-showcase .side-item {white-space:nowrap;padding:6px 8px;font-size:11px}
  .csf-showcase .app-main {padding:15px 14px;gap:12px}
  .csf-showcase .lesson-h3 {font-size:17.5px}
  .csf-showcase .float-layer {grid-template-columns:1fr}
  .csf-showcase .float-anchor {display:none}
  .csf-showcase .fa-offline {display:block}
  .csf-showcase .platform-strip {margin-top:56px}
  .csf-showcase .p-stat {padding:16px 14px}
  .csf-showcase .p-top {font-size:21px}
  .csf-showcase .feature-sec {padding:92px 0}
  .csf-showcase .feat-grid, .csf-showcase .feat-grid.flip {gap:28px}
  .csf-showcase .feat-title {font-size:30px}
  .csf-showcase .feat-desc {font-size:14.5px}
  .csf-showcase .chat-body {height:488px;padding:14px 12px}
  .csf-showcase .msg-ai {width:98%;padding:11px 12px}
  .csf-showcase .msg-user {max-width:92%}
  .csf-showcase .phon-grid {grid-template-columns:1fr}
  .csf-showcase .doc-body {padding:14px;gap:12px}
  .csf-showcase .doc-stats .d-stat {padding:10px}
  .csf-showcase .d-stat b {font-size:16px}
  .csf-showcase .code-shell {margin-top:32px}
  .csf-showcase .code-toolbar {padding:8px}
  .csf-showcase .code-ctrls {width:100%;justify-content:space-between;padding-top:2px}
  .csf-showcase .code-pane {height:470px;font-size:11.5px;line-height:21px}
  .csf-showcase .cl {grid-template-columns:33px minmax(max-content,1fr);min-height:21px;padding-right:12px}
  .csf-showcase .cl-num {padding-right:9px;font-size:10px}
  .csf-showcase .inline-note {margin-left:33px;margin-right:8px;padding-left:10px;padding-right:10px}
  .csf-showcase .inline-note.on {margin:3px 8px 8px 33px;padding:9px 10px;max-height:290px}
  .csf-showcase .kpi-grid {gap:8px;padding:12px 12px 0}
  .csf-showcase .kpi {padding:12px}
  .csf-showcase .kpi-num {font-size:24px}
  .csf-showcase .mini-bars {width:44px}
  .csf-showcase .dash-main {padding:10px 12px 12px}
  .csf-showcase .chart-card {padding:12px 10px}
  .csf-showcase .chart-svg .axis-text {font-size:20px}
  .csf-showcase .privacy-card {padding:15px}
  .csf-showcase .cta-section {padding:88px 0 72px}
  .csf-showcase .dl-matrix {grid-template-columns:1fr;margin-top:40px}
  .csf-showcase .sc-bar {padding:0 11px}
  .csf-showcase .sc-note {font-size:9.5px}
}

/* 减少动态偏好：关闭视差、漂浮与大幅位移；演示内容本身仍按控制器节奏呈现 */
@media(prefers-reduced-motion:reduce){
  :root:has(.csf-showcase) {scroll-behavior:auto}
  .csf-showcase .hero-mockup {transform:none!important}
  .csf-showcase .float-ui, .csf-showcase .title-cn, .csf-showcase .pulse-dot, .csf-showcase .eq i {animation:none!important}
  .csf-showcase .doc-shell.scanning .doc-scan {animation:none!important;opacity:0!important}
  html.js .csf-showcase .reveal {transform:none;transition:opacity .35s ease}
  html.js .csf-showcase .chat-item.pre {transform:none}
  html.js .csf-showcase .ext-card {transform:none}
  .csf-showcase .stream-text.typing::after, .csf-showcase .type-caret {animation:none}
}

/* 用户在导航栏主动选择“减少动态模式”：所有演示立即呈现完整静态终态 */
body.calm-mode .csf-showcase *, body.calm-mode .csf-showcase *::before, body.calm-mode .csf-showcase *::after {
  animation:none!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important;
}
body.calm-mode .csf-showcase .reveal {opacity:1!important;transform:none!important}
body.calm-mode .csf-showcase .hero-mockup {transform:none!important}

/* 补充组件微调（置于主样式之后，保证覆盖顺序） */
.csf-showcase .ts-tag {font-weight:560}
.csf-showcase .eq i {height:var(--h,40%);animation-delay:var(--ed,0s)}
.csf-showcase .mb0 {margin-bottom:0}
.csf-showcase .pipe-strip {padding:9px 18px;border-bottom:1px solid var(--line-soft);display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:rgba(0,0,0,.12)}
.csf-showcase .frac-eq {display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 14px;border-radius:9px;background:rgba(0,0,0,.26);border:1px solid rgba(113,112,255,.24);font-family:var(--font-mono)}
.csf-showcase .frac-eq .fe-top {font-size:16px;color:var(--text);white-space:nowrap}
.csf-showcase .frac-eq .fe-res {font-size:12px;color:#92f0bc;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.3);padding:2px 9px;border-radius:5px;white-space:nowrap}
.csf-showcase .switch-label {margin:0 0 9px;font:11px var(--font-mono);color:var(--dim);letter-spacing:.02em}
.csf-showcase .intro-split {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:64px;align-items:end}
.csf-showcase .intro-split .feat-desc {margin-bottom:8px}
.csf-showcase .code-pr-link {display:inline-flex;align-items:center;gap:6px;font:12px var(--font-mono);color:#b9c3ff;padding:6px 10px;border-radius:6px;background:rgba(113,112,255,.08);border:1px solid rgba(113,112,255,.22);transition:all .2s}
.csf-showcase .code-pr-link:hover {background:rgba(113,112,255,.16);color:#e6eaff}
.csf-showcase .footer-brand p {margin-top:7px;font-size:12px;color:var(--muted)}
.csf-showcase .footer-brand .brand {font-size:15px}
.csf-showcase .note-diff .plain {display:block;color:var(--muted)}
.csf-showcase .explain-text {margin-top:10px}
.csf-showcase .note-jump.active {border-color:rgba(113,112,255,.38);background:rgba(113,112,255,.08)}
.csf-showcase #chart-points circle {transition:opacity .25s}
.csf-showcase .code-pane {position:relative;scroll-behavior:auto}
.csf-showcase .cl {width:max-content;min-width:100%}
@media(max-width:640px){.csf-showcase .br-desktop {display:none}}

@media(max-width:1100px){
  .csf-showcase .intro-split {grid-template-columns:1fr;gap:20px;align-items:start}
}
@media(max-width:640px){
  .csf-showcase .pipe-strip {padding:8px 12px;gap:4px}
  .csf-showcase .pipe-step {font-size:9.5px;padding:3px 6px}
  .csf-showcase .frac-eq {padding:9px 12px}
}


/* ==========================================================================
   ChinaStudyFree × 聪聪学堂文档站 融合层
   Linear 深色骨架 + 文档站 #1890ff 主色 / 官方 Logo / Press 缓动与阴影
   ========================================================================== */
:root:has(.csf-showcase) {
  --docs:#1890ff;--docs-hover:#40a9ff;--docs-light:#69c0ff;--docs-soft:#91caff;--docs-deep:#096dd9;
  --star:#ffd666;--heart:#eb5757;--ease-doc:cubic-bezier(.22,1,.36,1);
}
.csf-showcase [hidden] {display:none!important}
.csf-showcase .docs-logo {width:26px;height:26px;border-radius:6px;flex:none}

/* 品牌按钮：融合文档站 #1890ff 与 .press-button:hover 阴影 */
.csf-showcase .btn-docs {
  background:linear-gradient(180deg,#40a9ff 0%,#1890ff 100%);color:#fff;
  border-color:rgba(255,255,255,.18);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 2px rgba(0,0,0,.4),0 8px 24px -10px rgba(24,144,255,.45);
}
.csf-showcase .btn-docs:hover {
  background:linear-gradient(180deg,#69b8ff 0%,#2c9cff 100%);transform:translateY(-2px);
  box-shadow:0 6px 16px rgb(24 144 255 / 22%),inset 0 1px 0 rgba(255,255,255,.25);
}

/* Hero 渐变桥接文档蓝与 Linear 靛蓝 */
.csf-showcase .title-en {
  background:linear-gradient(180deg,#ffffff 10%,#d8ecff 52%,#69c0ff 88%,#5e6ad2 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
}
.csf-showcase .title-cn {
  background:linear-gradient(100deg,#e6f4ff 8%,#69c0ff 45%,#1890ff 68%,#a3adff 98%);
  background-size:200% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;
}
.csf-showcase .hero-aurora::before {background:radial-gradient(circle,rgba(24,144,255,.22) 0%,rgba(94,106,210,.14) 38%,transparent 70%)}
.csf-showcase .hero-aurora::after {background:linear-gradient(90deg,transparent 5%,rgba(24,144,255,.35) 32%,rgba(130,143,255,.55) 50%,rgba(24,144,255,.35) 68%,transparent 95%);box-shadow:0 0 24px rgba(24,144,255,.4)}
.csf-showcase .hero-pill {background:rgba(24,144,255,.09);border-color:rgba(24,144,255,.28);color:#d6ecff}
.csf-showcase .hero-pill:hover {background:rgba(24,144,255,.15);border-color:rgba(24,144,255,.45)}
.csf-showcase .pill-mono {color:#91caff}
.csf-showcase .grad-word {background:linear-gradient(115deg,#f7f8f8 12%,#91d5ff 52%,#1890ff 78%,#7170ff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.csf-showcase .kicker {color:var(--docs-light)}
.csf-showcase .kicker-ico {background:rgba(24,144,255,.12);border-color:rgba(24,144,255,.26);color:#91caff}
.csf-showcase .b-ico {color:#91caff}

/* 导航：文档站下拉 + 搜索按钮 */
.csf-showcase .nav-links {gap:0}
.csf-showcase .nav-link {padding:0 10px}
.csf-showcase .nav-drop-wrap {position:relative}
.csf-showcase .nav-drop-btn {
  display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 10px;border-radius:6px;
  border:1px solid rgba(24,144,255,.26);background:rgba(24,144,255,.08);color:#bfe3ff;font-size:12.5px;font-weight:510;
  transition:all .18s ease;
}
.csf-showcase .nav-drop-btn:hover, .csf-showcase .nav-drop-wrap.open .nav-drop-btn {background:rgba(24,144,255,.16);color:#fff;border-color:rgba(24,144,255,.45)}
.csf-showcase .nav-drop-menu {
  position:absolute;top:40px;right:0;width:236px;padding:6px;border-radius:12px;z-index:120;
  background:rgba(17,18,21,.97);border:1px solid rgba(255,255,255,.11);
  box-shadow:0 24px 60px rgba(0,0,0,.6);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);
  display:none;
}
.csf-showcase .nav-drop-wrap.open .nav-drop-menu {display:block}
.csf-showcase .nav-drop-head {padding:6px 10px 8px;font:10px var(--font-mono);color:var(--dim);border-bottom:1px solid var(--line-soft);margin-bottom:4px}
.csf-showcase .nav-drop-item {
  display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:7px;
  font-size:12.5px;color:var(--text-2);transition:background .15s,color .15s,transform .18s var(--ease-doc);
}
.csf-showcase .nav-drop-item:hover {background:rgba(24,144,255,.11);color:#fff;transform:translateY(-1px)}
.csf-showcase .nav-drop-item small {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .nav-drop-sep {height:1px;background:var(--line-soft);margin:4px 6px}
.csf-showcase .search-trigger {
  display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px;border-radius:6px;
  border:1px solid var(--line);background:rgba(255,255,255,.03);color:var(--muted);font-size:12px;
  transition:all .18s;
}
.csf-showcase .search-trigger:hover {color:var(--text);border-color:rgba(24,144,255,.35);background:rgba(24,144,255,.07)}
.csf-showcase .kbd {display:inline-flex;align-items:center;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.05);border:1px solid var(--line);font:10px var(--font-mono);color:var(--dim)}

/* 文档链接按钮 */
.csf-showcase .doc-link-row {display:flex;align-items:center;flex-wrap:wrap;gap:9px}
.csf-showcase .doc-link-btn {
  display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:8px;
  border:1px solid rgba(24,144,255,.3);background:rgba(24,144,255,.09);color:#a6dcff;
  font-size:12.5px;font-weight:510;text-decoration:none;
  transition:all .22s var(--ease-doc);
}
.csf-showcase .doc-link-btn:hover {background:rgba(24,144,255,.17);border-color:rgba(24,144,255,.5);color:#fff;transform:translateY(-1px);box-shadow:0 6px 16px rgb(24 144 255 / 22%)}
.csf-showcase .doc-link-ghost {
  display:inline-flex;align-items:center;gap:5px;padding:8px 11px;border-radius:8px;
  border:1px solid var(--line-soft);background:rgba(255,255,255,.02);color:var(--muted);font-size:12px;
  transition:all .2s var(--ease-doc);
}
.csf-showcase .doc-link-ghost:hover {color:var(--text);border-color:var(--line-strong);transform:translateY(-1px)}
.csf-showcase .doc-badge-tag {
  display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:6px;font-size:11px;font-weight:510;
  color:#91caff;background:rgba(24,144,255,.08);border:1px solid rgba(24,144,255,.22);white-space:nowrap;
  transition:all .18s;
}
.csf-showcase .doc-badge-tag:hover {background:rgba(24,144,255,.16);color:#fff;transform:translateY(-1px)}
.csf-showcase .stage-head-links {display:flex;align-items:center;gap:7px;flex-wrap:wrap}

/* Hero 搜索触发条与快捷键 */
.csf-showcase .hero-search {
  margin:16px auto 0;display:flex;align-items:center;justify-content:space-between;gap:12px;width:min(470px,100%);
  height:40px;padding:0 10px 0 14px;border-radius:9px;border:1px solid var(--line);background:rgba(255,255,255,.025);
  color:var(--muted);font-size:12.5px;text-align:left;transition:all .2s;
}
.csf-showcase .hero-search:hover {border-color:rgba(24,144,255,.4);background:rgba(24,144,255,.05);color:var(--text-2)}
.csf-showcase .hero-search-l {display:flex;align-items:center;gap:8px;min-width:0}
.csf-showcase .hero-search-l span {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* Hero 模型内的真实产品界面 */
.csf-showcase .app-grid {grid-template-columns:192px minmax(0,1fr) 248px;min-height:496px}
.csf-showcase .hud-rewards {display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.csf-showcase .hud-pill {display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:5px;background:rgba(255,255,255,.035);border:1px solid var(--line-soft);font:11px var(--font-mono);color:var(--text-2)}
.csf-showcase .hud-pill.gold {color:#ffe08a;border-color:rgba(255,214,102,.25);background:rgba(255,214,102,.07)}
.csf-showcase .hud-pill.heart {color:#ff9c9e;border-color:rgba(235,87,87,.25);background:rgba(235,87,87,.07)}
.csf-showcase .kc-steps {display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.csf-showcase .kc-step {padding:6px 4px;border-radius:6px;text-align:center;font-size:10.5px;color:var(--muted);background:rgba(255,255,255,.02);border:1px solid var(--line-soft);transition:all .22s var(--ease-doc)}
.csf-showcase .kc-step.on {color:#e3f2ff;background:rgba(24,144,255,.14);border-color:rgba(24,144,255,.38)}
.csf-showcase .kc-step.done {color:#8ee6b6;border-color:rgba(16,185,129,.22)}
.csf-showcase .hero-kcard {min-height:206px}
.csf-showcase .kc-head {display:flex;align-items:center;gap:10px}
.csf-showcase .kc-icon {width:34px;height:34px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:rgba(24,144,255,.14);border:1px solid rgba(24,144,255,.28);color:#69c0ff;flex:none}
.csf-showcase .kc-icon .ic {width:18px;height:18px}
.csf-showcase .kc-kicker {font-size:11px;color:#91caff;font-weight:510}
.csf-showcase .kc-title-sm {font-size:16px;font-weight:560;color:var(--text);letter-spacing:-.02em;margin-top:1px}
.csf-showcase .kc-desc {margin-top:10px;font-size:12.5px;color:var(--text-2);line-height:1.7}
.csf-showcase .kc-visual {margin-top:11px;padding:10px 12px;border-radius:8px;background:rgba(0,0,0,.26);border:1px solid var(--line-soft);font-size:12px;color:var(--text-2)}
.csf-showcase .formula-line {display:flex;align-items:center;justify-content:space-between;gap:8px;font:13px var(--font-mono);color:#d6ecff}
.csf-showcase .formula-line b {color:#8ee6b6;font-weight:510}
.csf-showcase .vs-two {display:grid;grid-template-columns:1fr 1fr;gap:8px}
.csf-showcase .vs-box {padding:7px 9px;border-radius:6px;font-size:11.5px;line-height:1.5}
.csf-showcase .vs-box.bad {background:rgba(229,72,77,.08);border:1px solid rgba(229,72,77,.24);color:#ffadb0}
.csf-showcase .vs-box.good {background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.24);color:#9cecc2}
.csf-showcase .lesson-action-row {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:auto}
.csf-showcase .lock-hint {display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--muted)}
.csf-showcase .lock-hint.ok {color:#8ee6b6}
.csf-showcase .hero-q-opts {display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.csf-showcase .app-switch-fade {transition:opacity .22s var(--ease-doc),transform .22s var(--ease-doc)}
.csf-showcase .app-switch-fade.out {opacity:0;transform:translateY(8px)}

/* 右侧每日任务与激励栏 */
.csf-showcase .quest-item {padding:10px 11px;border-radius:8px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft)}
.csf-showcase .quest-top {display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--text-2);margin-bottom:6px}
.csf-showcase .quest-top span:last-child {font:10.5px var(--font-mono);color:var(--muted)}
.csf-showcase .quest-item.done .quest-top {color:#8ee6b6}
.csf-showcase .q-bar {height:4px;border-radius:4px;background:rgba(255,255,255,.06);overflow:hidden}
.csf-showcase .q-bar i {display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#1890ff,#69c0ff)}
.csf-showcase .quest-item.done .q-bar i {background:#10b981}
.csf-showcase .streak-mini {padding:11px 12px;border-radius:9px;background:rgba(255,214,102,.05);border:1px solid rgba(255,214,102,.18);font-size:11.5px;color:var(--text-2)}
.csf-showcase .streak-mini b {color:#ffe08a;font-weight:560}
.csf-showcase .streak-mini small {display:block;margin-top:5px;color:var(--muted);font-size:10.5px;line-height:1.5}

/* ==========================================================================
   功能 1：四张教学卡 + 解锁练习 + SRS 错题本
   ========================================================================== */
.csf-showcase .loop-steps-bar {display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--line-soft);background:rgba(255,255,255,.012)}
.csf-showcase .k-tab {display:flex;align-items:center;gap:6px;padding:6px 11px;border-radius:7px;border:1px solid var(--line-soft);background:rgba(255,255,255,.02);color:var(--muted);font-size:12px;font-weight:510;transition:all .25s var(--ease-doc)}
.csf-showcase .k-tab-num {width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font:10.5px var(--font-mono);background:rgba(255,255,255,.05)}
.csf-showcase .k-tab.on {color:#e6f4ff;background:rgba(24,144,255,.13);border-color:rgba(24,144,255,.42);box-shadow:0 0 0 3px rgba(24,144,255,.07)}
.csf-showcase .k-tab.on .k-tab-num {background:#1890ff;color:#fff}
.csf-showcase .k-tab.done {color:var(--text-2);border-color:rgba(16,185,129,.2)}
.csf-showcase .k-tab.done .k-tab-num {background:rgba(16,185,129,.16);color:#8ee6b6}
.csf-showcase .loop-card-body {padding:18px 20px 16px;min-height:238px}
.csf-showcase .lc-badge {display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border-radius:5px;font-size:11px;font-weight:510;background:rgba(24,144,255,.12);color:#91caff;border:1px solid rgba(24,144,255,.25)}
.csf-showcase .lc-title {margin-top:10px;font-size:21px;font-weight:560;letter-spacing:-.025em;color:var(--text)}
.csf-showcase .lc-desc {margin-top:8px;font-size:13.5px;line-height:1.75;color:var(--text-2)}
.csf-showcase .lc-extra {margin-top:13px}
.csf-showcase .lc-quote {padding:10px 12px;border-radius:8px;background:rgba(24,144,255,.07);border-left:3px solid var(--docs);font-size:12.5px;color:#d6ecff;line-height:1.6}
.csf-showcase .frac-mini {display:flex;gap:4px;align-items:center}
.csf-showcase .frac-mini i {height:30px;flex:1;border-radius:5px;border:1px dashed rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font:12px var(--font-mono);font-style:normal;color:var(--muted)}
.csf-showcase .frac-mini i.f {border-style:solid;border-color:rgba(24,144,255,.45);background:rgba(24,144,255,.32);color:#fff}
.csf-showcase .loop-foot {padding:13px 20px;border-top:1px solid var(--line-soft);background:rgba(255,255,255,.014);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.csf-showcase .loop-practice {padding:14px 20px 16px;border-top:1px dashed rgba(24,144,255,.25);background:rgba(24,144,255,.035)}
.csf-showcase .lp-head {display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:#91caff;margin-bottom:8px}
.csf-showcase .lp-q {font-size:14px;font-weight:510;color:var(--text);margin-bottom:9px}
.csf-showcase .lp-opts {display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.csf-showcase .lp-fb {margin-top:9px;font-size:12px;color:var(--muted);line-height:1.55;min-height:18px}
.csf-showcase .lp-fb.ok {color:#8ee6b6}.csf-showcase .lp-fb.no {color:#ff9fa2}

.csf-showcase .srs-panel {padding:15px 20px 17px;border-top:1px solid var(--line-soft);background:rgba(0,0,0,.2)}
.csf-showcase .srs-head {display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:11px}
.csf-showcase .srs-head b {font-size:12.5px;font-weight:560;color:var(--text)}
.csf-showcase .srs-head span {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .srs-flow {display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.csf-showcase .srs-box {position:relative;padding:9px 10px;border-radius:8px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft);transition:all .35s var(--ease-doc)}
.csf-showcase .srs-box b {display:block;font:12px var(--font-mono);color:var(--text-2)}
.csf-showcase .srs-box small {display:block;margin-top:3px;font-size:10.5px;color:var(--muted)}
.csf-showcase .srs-box.on {background:rgba(24,144,255,.14);border-color:rgba(24,144,255,.55);box-shadow:0 0 0 3px rgba(24,144,255,.1);transform:translateY(-2px)}
.csf-showcase .srs-box.on b {color:#a6dcff}
.csf-showcase .srs-box.grad-on {background:rgba(16,185,129,.13);border-color:rgba(16,185,129,.5);box-shadow:0 0 0 3px rgba(16,185,129,.1)}
.csf-showcase .srs-ctrl {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.csf-showcase .mini-btn {display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:6px;border:1px solid var(--line);background:rgba(255,255,255,.035);color:var(--text-2);font-size:11.5px;font-weight:510;transition:all .18s var(--ease-doc)}
.csf-showcase .mini-btn:hover {background:rgba(24,144,255,.12);border-color:rgba(24,144,255,.38);color:#fff;transform:translateY(-1px)}
.csf-showcase .mini-btn.blue {border-color:rgba(24,144,255,.32);background:rgba(24,144,255,.1);color:#bfe3ff}
.csf-showcase .mini-btn.green {border-color:rgba(16,185,129,.3);background:rgba(16,185,129,.08);color:#9cecc2}
.csf-showcase .srs-status {font-size:11.5px;color:var(--muted);font-family:var(--font-mono)}

/* ==========================================================================
   功能 2：游戏化激励（试算器 + 红心护盾 + 联赛 + 真实代码打字机）
   ========================================================================== */
.csf-showcase .gami-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:44px;margin-bottom:14px}
.csf-showcase .g-card {padding:16px;border-radius:12px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft);display:flex;flex-direction:column;gap:11px;min-width:0;transition:border-color .2s}
.csf-showcase .g-card:hover {border-color:rgba(24,144,255,.22)}
.csf-showcase .g-card-h {display:flex;align-items:center;justify-content:space-between;gap:8px}
.csf-showcase .g-card-h b {font-size:13.5px;font-weight:560;color:var(--text)}
.csf-showcase .g-card-h span {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .range-row {display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--muted)}
.csf-showcase .range-row b {font:13px var(--font-mono);color:var(--text)}
.csf-showcase input[type=range] {width:100%;accent-color:#1890ff;height:4px;cursor:pointer}
.csf-showcase .switch-wrap {display:flex;flex-wrap:wrap;gap:6px}
.csf-showcase .switch-pill {display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:6px;border:1px solid var(--line);background:rgba(255,255,255,.025);color:var(--muted);font-size:11.5px;font-weight:510;transition:all .18s}
.csf-showcase .switch-pill::before {content:"";width:6px;height:6px;border-radius:50%;background:var(--dim);transition:background .18s}
.csf-showcase .switch-pill.on {background:rgba(24,144,255,.12);border-color:rgba(24,144,255,.36);color:#d6ecff}
.csf-showcase .switch-pill.on::before {background:#1890ff;box-shadow:0 0 8px rgba(24,144,255,.7)}
.csf-showcase .calc-out {display:grid;grid-template-columns:repeat(3,1fr);gap:7px;padding:11px;border-radius:9px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft)}
.csf-showcase .co-cell small {display:block;font-size:10.5px;color:var(--muted)}
.csf-showcase .co-big {font:560 25px/1.25 var(--font-sans);letter-spacing:-.04em;color:var(--text);font-variant-numeric:tabular-nums}
.csf-showcase .co-big.gold {color:#ffe08a}.csf-showcase .co-big.blue {color:#69c0ff}
.csf-showcase .stars-row {display:flex;gap:3px;margin-top:6px}
.csf-showcase .stars-row svg {width:18px;height:18px;fill:rgba(255,255,255,.12);transition:fill .25s,transform .25s}
.csf-showcase .stars-row svg.on {fill:var(--star);transform:scale(1.08)}
.csf-showcase .calc-break {font:10.5px/1.6 var(--font-mono);color:var(--dim);min-height:32px}
.csf-showcase .gv-test {display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid var(--line-soft);margin-top:auto}
.csf-showcase .gv-badge {font:11px var(--font-mono);padding:3px 7px;border-radius:5px;color:var(--muted);background:rgba(255,255,255,.04)}
.csf-showcase .gv-badge.pass {color:#8ee6b6;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.28)}

.csf-showcase .hearts-line {display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.csf-showcase .heart-ic {width:24px;height:24px;transition:transform .25s,opacity .25s}
.csf-showcase .heart-ic path {fill:#eb5757;transition:fill .25s}
.csf-showcase .heart-ic.off path {fill:rgba(255,255,255,.09)}
.csf-showcase .heart-ic.pop {transform:scale(1.2)}
.csf-showcase .sim-stats {display:grid;grid-template-columns:1fr 1fr;gap:7px}
.csf-showcase .sim-stat {padding:9px 10px;border-radius:8px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft)}
.csf-showcase .sim-stat small {display:block;font-size:10.5px;color:var(--muted)}
.csf-showcase .sim-stat b {font:560 20px var(--font-mono);color:var(--text)}
.csf-showcase .sim-log {padding:8px 10px;border-radius:7px;background:rgba(0,0,0,.24);font-size:11px;line-height:1.5;color:var(--muted);min-height:44px;font-family:var(--font-mono)}
.csf-showcase .sim-log.good {color:#8ee6b6;border:1px solid rgba(16,185,129,.2)}
.csf-showcase .sim-log.warn {color:#ffd666;border:1px solid rgba(255,214,102,.22)}

.csf-showcase .tier-badges {display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.csf-showcase .tier-b {padding:5px 2px;text-align:center;font-size:10.5px;border-radius:5px;color:var(--muted);background:rgba(255,255,255,.025);border:1px solid var(--line-soft)}
.csf-showcase .tier-b.gold-on {color:#ffe08a;background:rgba(255,214,102,.1);border-color:rgba(255,214,102,.35)}
.csf-showcase .lg-list {display:flex;flex-direction:column;gap:5px;margin-top:2px}
.csf-showcase .lg-row {display:grid;grid-template-columns:76px 1fr 46px;align-items:center;gap:8px;font-size:11px;color:var(--text-2);padding:3px 6px;border-radius:5px}
.csf-showcase .lg-row.me {background:rgba(24,144,255,.12);border:1px solid rgba(24,144,255,.3);color:#fff}
.csf-showcase .lg-bar {height:6px;border-radius:4px;background:rgba(255,255,255,.06);overflow:hidden}
.csf-showcase .lg-bar i {display:block;height:100%;background:linear-gradient(90deg,#1890ff,#69c0ff);border-radius:4px;transition:width .8s var(--ease-doc)}
.csf-showcase .lg-val {text-align:right;font:10.5px var(--font-mono);color:var(--muted)}
.csf-showcase .lg-note {font:10px var(--font-mono);color:var(--dim);line-height:1.5}

.csf-showcase .tok-jk {color:#69c0ff}.csf-showcase .tok-b {color:#c4b5fd}
.csf-showcase .gate-sub {font-size:10.5px;color:var(--dim);line-height:1.5}

/* ==========================================================================
   功能 3：离线语音包安装 / 断网 / 缓存清理边界
   ========================================================================== */
.csf-showcase .of-subbar {padding:10px 16px;border-bottom:1px solid var(--line-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:rgba(255,255,255,.012)}
.csf-showcase .net-pill {display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:99px;border:1px solid rgba(16,185,129,.3);background:rgba(16,185,129,.09);color:#8ee6b6;font-size:11.5px;font-weight:510;transition:all .2s}
.csf-showcase .net-pill::before {content:"";width:6px;height:6px;border-radius:50%;background:var(--emerald)}
.csf-showcase .net-pill.off {border-color:rgba(229,72,77,.35);background:rgba(229,72,77,.09);color:#ff9fa2}
.csf-showcase .net-pill.off::before {background:var(--red)}
.csf-showcase .of-body {padding:16px 18px;display:flex;flex-direction:column;gap:12px}
.csf-showcase .src-panel {padding:12px;border-radius:10px;background:rgba(0,0,0,.22);border:1px solid var(--line-soft)}
.csf-showcase .src-title {font-size:11px;color:var(--muted);margin-bottom:8px;display:flex;justify-content:space-between;gap:8px}
.csf-showcase .src-title span:last-child {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .src-row {display:grid;grid-template-columns:112px 1fr 92px;align-items:center;gap:9px;padding:6px 8px;border-radius:6px;font-size:11.5px;color:var(--muted);border:1px solid transparent;transition:all .3s}
.csf-showcase .src-row.pick {background:rgba(24,144,255,.1);border-color:rgba(24,144,255,.3);color:#e3f2ff}
.csf-showcase .src-meter {height:5px;border-radius:4px;background:rgba(255,255,255,.06);overflow:hidden}
.csf-showcase .src-meter i {display:block;height:100%;width:0;background:linear-gradient(90deg,var(--brand),var(--docs-light));transition:width .6s var(--ease-doc)}
.csf-showcase .src-row.pick .src-meter i {background:linear-gradient(90deg,#1890ff,#69c0ff)}
.csf-showcase .src-ms {text-align:right;font:10.5px var(--font-mono);color:var(--dim)}
.csf-showcase .src-row.pick .src-ms {color:#91caff}

.csf-showcase .batch-box {padding:13px 14px;border-radius:10px;background:rgba(24,144,255,.05);border:1px solid rgba(24,144,255,.2);transition:border-color .3s}
.csf-showcase .batch-top {display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.csf-showcase .batch-num {font:560 26px/1.2 var(--font-sans);letter-spacing:-.03em;color:var(--text);font-variant-numeric:tabular-nums}
.csf-showcase .batch-num span {font-size:13px;color:var(--muted);font-weight:400;margin-left:4px}
.csf-showcase .batch-pct {font:13px var(--font-mono);color:#69c0ff}
.csf-showcase .of-track {height:8px;border-radius:6px;background:rgba(255,255,255,.06);overflow:hidden;margin:10px 0 8px}
.csf-showcase .of-track i {display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,#1890ff,#69c0ff);transition:width .2s var(--ease-doc);box-shadow:0 0 14px rgba(24,144,255,.4)}
.csf-showcase .batch-meta {display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--muted)}
.csf-showcase .fps-tag {font:10px var(--font-mono);color:#8ee6b6;padding:2px 6px;border-radius:4px;background:rgba(16,185,129,.09)}

.csf-showcase .tts-off-card {padding:12px 14px;border-radius:10px}
.csf-showcase .tts-off-row {display:flex;align-items:center;justify-content:space-between;gap:10px}
.csf-showcase .tts-off-title {font-size:12.5px;font-weight:510;color:var(--text)}
.csf-showcase .tts-off-sub {font-size:11px;color:var(--muted);margin-top:3px}

.csf-showcase .storage-compare {display:grid;grid-template-columns:1fr 1fr;gap:10px}
.csf-showcase .bucket {padding:12px;border-radius:10px;background:rgba(255,255,255,.02);border:1px solid var(--line-soft)}
.csf-showcase .bucket.keep {background:rgba(16,185,129,.04);border-color:rgba(16,185,129,.22)}
.csf-showcase .bucket-h {display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;font-weight:560;color:var(--text-2);margin-bottom:9px}
.csf-showcase .cache-chips {display:flex;flex-direction:column;gap:6px}
.csf-showcase .cache-chip {display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,.035);font-size:11px;color:var(--text-2);transition:all .4s var(--ease-doc)}
.csf-showcase .cache-chip span:last-child {font:10px var(--font-mono);color:var(--muted)}
.csf-showcase .cache-chip.cleared {opacity:.25;transform:scale(.97);text-decoration:line-through}
.csf-showcase .keep-item {display:flex;align-items:center;gap:7px;padding:6px 8px;border-radius:6px;background:rgba(16,185,129,.06);font-size:11px;color:#b6f0cf;margin-bottom:5px}
.csf-showcase .keep-item .ic {width:12px;height:12px;color:#8ee6b6}
.csf-showcase .keep-foot {margin-top:8px;font-size:10.5px;color:var(--muted);line-height:1.5}

/* ==========================================================================
   功能 4：云端同步 & 班级报告
   ========================================================================== */
.csf-showcase .class-subbar {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 18px 0}
.csf-showcase .class-code-lg {display:inline-flex;align-items:center;gap:10px;padding:7px 12px;border-radius:8px;background:rgba(255,255,255,.03);border:1px solid var(--line);font-size:12px;color:var(--muted)}
.csf-showcase .class-code-lg b {font:560 16px var(--font-mono);letter-spacing:.16em;color:#e6f4ff}
.csf-showcase .class-code-lg button {border:1px solid var(--line-soft);background:rgba(255,255,255,.04);color:var(--text-2);padding:2px 8px;border-radius:5px;font-size:11px}
.csf-showcase .kpi-num.blue {color:#69c0ff}.csf-showcase .kpi-num.gold {color:#ffe08a}

.csf-showcase .sync-view-wrap {padding:16px}
.csf-showcase .sync-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.csf-showcase .sync-status {padding:10px 11px;border-radius:8px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft);font-size:11.5px;color:var(--muted);line-height:1.55;min-height:54px}
.csf-showcase .sync-status.ok {color:#9cecc2;border-color:rgba(16,185,129,.26);background:rgba(16,185,129,.06)}
.csf-showcase .sync-status.err {color:#ffb3b5;border-color:rgba(229,72,77,.3);background:rgba(229,72,77,.07)}
.csf-showcase details.sync-details {border:1px solid var(--line-soft);border-radius:8px;background:rgba(255,255,255,.018);padding:9px 11px}
.csf-showcase details.sync-details summary {cursor:pointer;font-size:12px;color:var(--muted);list-style:none;display:flex;justify-content:space-between;align-items:center}
.csf-showcase details.sync-details summary::-webkit-details-marker {display:none}
.csf-showcase details.sync-details summary::after {content:"＋";font-size:12px;color:var(--dim)}
.csf-showcase details.sync-details[open] summary::after {content:"－"}
.csf-showcase .sync-input {width:100%;margin:10px 0 8px;padding:8px 10px;border-radius:6px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--text);font:12px var(--font-mono)}
.csf-showcase .sync-input:focus {border-color:var(--docs);outline:none}
.csf-showcase .debounce-track {height:5px;border-radius:4px;background:rgba(255,255,255,.06);overflow:hidden}
.csf-showcase .debounce-track i {display:block;height:100%;width:0;background:linear-gradient(90deg,#1890ff,#69c0ff)}
.csf-showcase .sync-big-xp {font:560 26px var(--font-sans);letter-spacing:-.03em;color:var(--text)}

.csf-showcase .lock-nodes {display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}
.csf-showcase .ln-card {padding:9px 8px;border-radius:8px;background:rgba(0,0,0,.26);border:1px solid var(--line-soft);text-align:center}
.csf-showcase .ln-card.cloud {border-color:rgba(24,144,255,.3);background:rgba(24,144,255,.06)}
.csf-showcase .ln-card b {display:block;font-size:11.5px;color:var(--text-2)}
.csf-showcase .ln-card span {display:block;margin-top:4px;font:11px var(--font-mono);color:var(--muted)}
.csf-showcase .ln-card.cloud span {color:#69c0ff}
.csf-showcase .lock-banner {padding:9px 10px;border-radius:8px;font-size:11.5px;line-height:1.5;background:rgba(255,255,255,.03);color:var(--muted);border:1px solid var(--line-soft)}
.csf-showcase .lock-banner.ok {background:rgba(16,185,129,.08);border-color:rgba(16,185,129,.28);color:#9cecc2}
.csf-showcase .lock-banner.conflict {background:rgba(229,72,77,.09);border-color:rgba(229,72,77,.35);color:#ffb3b5}

/* ==========================================================================
   功能总览补充条 + 文档导航 Hub（1:1 融合 china-study-docs）
   ========================================================================== */
.csf-showcase .more-feat {margin-top:56px;padding:20px;border-radius:14px;background:rgba(255,255,255,.018);border:1px solid var(--line-soft)}
.csf-showcase .mf-head {display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.csf-showcase .mf-head b {font-size:14px;font-weight:560;color:var(--text)}
.csf-showcase .mf-head span {font-size:12px;color:var(--muted)}
.csf-showcase .mf-grid {display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.csf-showcase .mf-item {display:flex;align-items:flex-start;gap:9px;padding:11px 12px;border-radius:9px;background:rgba(255,255,255,.022);border:1px solid var(--line-soft);transition:all .2s var(--ease-doc)}
.csf-showcase .mf-item:hover {background:rgba(24,144,255,.07);border-color:rgba(24,144,255,.28);transform:translateY(-1px)}
.csf-showcase .mf-item b {display:block;font-size:12.5px;font-weight:510;color:var(--text-2)}
.csf-showcase .mf-item small {display:block;margin-top:3px;font-size:11px;color:var(--muted);line-height:1.5}
.csf-showcase .mf-item .ic {width:14px;height:14px;color:#69c0ff;margin-top:2px}

.csf-showcase .docs-sec {position:relative;padding:120px 0 104px;scroll-margin-top:72px}
.csf-showcase .docs-sec::before {content:"";position:absolute;top:0;left:50%;transform:translateX(-50%);width:min(1184px,calc(100% - 64px));height:1px;background:linear-gradient(90deg,transparent,rgba(24,144,255,.3),transparent)}
.csf-showcase .docs-banner {padding:26px 28px;border-radius:16px;background:linear-gradient(135deg,rgba(24,144,255,.12),rgba(94,106,210,.08) 50%,rgba(255,255,255,.02));border:1px solid rgba(24,144,255,.24);display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;position:relative;overflow:hidden}
.csf-showcase .docs-banner-l {display:flex;align-items:center;gap:18px;min-width:0}
.csf-showcase .docs-logo-xl {width:56px;height:56px;border-radius:14px;flex:none;box-shadow:0 10px 30px -8px rgba(24,144,255,.5)}
.csf-showcase .docs-banner h2 {margin:0;font-size:clamp(26px,3.4vw,40px);font-weight:560;letter-spacing:-.035em;line-height:1.15;color:var(--text)}
.csf-showcase .docs-banner-sub {margin-top:7px;font-size:14px;color:var(--text-2);line-height:1.65}
.csf-showcase .docs-tags {display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.csf-showcase .docs-banner-r {display:flex;flex-wrap:wrap;gap:10px}

.csf-showcase .docs-search-card {margin-top:18px;padding:18px;border-radius:14px;background:rgba(255,255,255,.024);border:1px solid var(--line);position:relative;z-index:5}
.csf-showcase .ds-input-wrap {display:flex;align-items:center;gap:11px;padding:0 14px;height:48px;border-radius:10px;background:rgba(0,0,0,.3);border:1px solid rgba(24,144,255,.3);transition:box-shadow .2s,border-color .2s}
.csf-showcase .ds-input-wrap:focus-within {border-color:#1890ff;box-shadow:0 0 0 4px rgba(24,144,255,.14)}
.csf-showcase .ds-input-wrap .ic {color:#69c0ff;width:18px;height:18px}
.csf-showcase .ds-input {flex:1;border:0;background:transparent;color:var(--text);font-size:14.5px;outline:none;min-width:0}
.csf-showcase .ds-input::placeholder {color:var(--dim)}
.csf-showcase .ds-results-meta {display:flex;align-items:center;justify-content:space-between;margin:12px 2px 8px;font-size:11.5px;color:var(--muted)}
.csf-showcase .ds-results {display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.csf-showcase .ds-item {display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:11px 13px;border-radius:9px;background:rgba(0,0,0,.22);border:1px solid var(--line-soft);text-align:left;transition:all .18s var(--ease-doc)}
.csf-showcase .ds-item:hover {background:rgba(24,144,255,.09);border-color:rgba(24,144,255,.36);transform:translateY(-1px)}
.csf-showcase .ds-item b {display:block;font-size:13px;font-weight:510;color:var(--text-2)}
.csf-showcase .ds-item p {margin:4px 0 0;font-size:11.5px;color:var(--muted);line-height:1.5}
.csf-showcase .ds-item .ds-cat {flex:none;font:10px var(--font-mono);color:#69c0ff;padding:3px 6px;border-radius:4px;background:rgba(24,144,255,.1)}
.csf-showcase mark {background:rgba(24,144,255,.26);color:#bfe3ff;border-radius:3px;padding:0 1px}

.csf-showcase .docs-grid {margin-top:16px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.csf-showcase .d-card {padding:16px;border-radius:12px;background:rgba(255,255,255,.022);border:1px solid var(--line-soft);display:flex;flex-direction:column;transition:border-color .2s,background .2s,transform .22s var(--ease-doc)}
.csf-showcase .d-card:hover {border-color:rgba(24,144,255,.3);background:rgba(255,255,255,.034);transform:translateY(-2px)}
.csf-showcase .d-card-h {display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:11px;border-bottom:1px solid var(--line-soft);margin-bottom:9px}
.csf-showcase .d-card-h a {display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:560;color:var(--text)}
.csf-showcase .d-card-h a:hover {color:#69c0ff}
.csf-showcase .d-card-h a:hover {transform:translateY(-1px)}
.csf-showcase .d-card-h .d-path {font:10px var(--font-mono);color:var(--dim)}
.csf-showcase .d-ico {width:24px;height:24px;border-radius:6px;background:rgba(24,144,255,.12);border:1px solid rgba(24,144,255,.22);color:#69c0ff;display:inline-flex;align-items:center;justify-content:center}
.csf-showcase .d-ico .ic {width:13px;height:13px}
.csf-showcase .d-links {display:flex;flex-direction:column;gap:2px}
.csf-showcase .d-links a {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 7px;border-radius:6px;font-size:12px;color:var(--muted);transition:all .18s var(--ease-doc)}
.csf-showcase .d-links a:hover {color:#d6ecff;background:rgba(24,144,255,.08);transform:translateY(-1px)}
.csf-showcase .d-links a span:last-child {font-size:10px;opacity:.45;font-family:var(--font-mono)}
.csf-showcase .d-extra {margin-top:auto;padding-top:10px;font-size:11px;color:var(--dim);line-height:1.55}
.csf-showcase .rel-box {padding:8px 9px;border-radius:7px;background:rgba(0,0,0,.24);margin-bottom:6px;font-size:11px;color:var(--text-2);line-height:1.45}
.csf-showcase .rel-box b {font:11px var(--font-mono);color:#69c0ff;margin-right:5px}

.csf-showcase .docs-meta-strip {margin-top:14px;padding:18px 20px;border-radius:12px;background:rgba(0,0,0,.24);border:1px solid var(--line-soft);display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.csf-showcase .dm-cell small {display:block;font-size:10.5px;color:var(--dim);font-family:var(--font-mono);margin-bottom:5px}
.csf-showcase .dm-cell b {display:block;font-size:12.5px;font-weight:510;color:var(--text-2)}
.csf-showcase .dm-cell span {display:block;margin-top:3px;font-size:11px;color:var(--muted);line-height:1.5}
.csf-showcase .dm-cell a {color:#69c0ff}
.csf-showcase .dm-cell a:hover {text-decoration:underline}

/* ==========================================================================
   Ctrl + K 文档搜索弹窗
   ========================================================================== */
.csf-showcase .modal-backdrop {
  position:fixed;inset:0;z-index:300;background:rgba(1,1,2,.7);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
  display:flex;align-items:flex-start;justify-content:center;padding:11vh 20px 40px;
  opacity:0;pointer-events:none;transition:opacity .22s ease;
}
.csf-showcase .modal-backdrop.open {opacity:1;pointer-events:auto}
.csf-showcase .search-modal {
  width:min(680px,100%);max-height:76vh;display:flex;flex-direction:column;
  border-radius:14px;background:#121317;border:1px solid rgba(255,255,255,.13);
  box-shadow:0 40px 100px rgba(0,0,0,.75),0 0 0 1px rgba(0,0,0,.5),0 0 90px -30px rgba(24,144,255,.35);
  transform:translateY(12px) scale(.985);transition:transform .22s var(--ease-doc);overflow:hidden;
}
.csf-showcase .modal-backdrop.open .search-modal {transform:none}
.csf-showcase .sm-input-row {display:flex;align-items:center;gap:11px;padding:15px 18px;border-bottom:1px solid var(--line-soft)}
.csf-showcase .sm-input-row .ic {color:#69c0ff;width:18px;height:18px}
.csf-showcase .sm-input {flex:1;border:0;background:transparent;color:var(--text);font-size:16px;outline:none}
.csf-showcase .sm-esc {font:10px var(--font-mono);padding:3px 7px;border-radius:5px;background:rgba(255,255,255,.05);color:var(--muted);border:1px solid var(--line)}
.csf-showcase .sm-body {overflow-y:auto;padding:8px;scrollbar-width:thin;scrollbar-color:#2b2c34 transparent}
.csf-showcase .sm-item {display:flex;align-items:flex-start;justify-content:space-between;gap:12px;width:100%;padding:11px 12px;border-radius:9px;border:1px solid transparent;background:transparent;text-align:left}
.csf-showcase .sm-item:hover {background:rgba(24,144,255,.07)}
.csf-showcase .sm-item.active {background:rgba(24,144,255,.13);border-color:rgba(24,144,255,.32)}
.csf-showcase .sm-item b {display:block;font-size:13.5px;font-weight:510;color:var(--text)}
.csf-showcase .sm-item p {margin:4px 0 0;font-size:12px;color:var(--muted);line-height:1.5}
.csf-showcase .sm-item small {display:block;margin-top:4px;font:10.5px var(--font-mono);color:var(--dim)}
.csf-showcase .sm-tag {flex:none;font:10px var(--font-mono);color:#69c0ff;padding:3px 7px;border-radius:5px;background:rgba(24,144,255,.1)}
.csf-showcase .sm-foot {padding:10px 16px;border-top:1px solid var(--line-soft);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11px;color:var(--dim);background:rgba(255,255,255,.012)}
.csf-showcase .sm-foot span b {font-weight:400;color:var(--muted)}

/* ==========================================================================
   融合版响应式
   ========================================================================== */
@media(max-width:1180px){
  .csf-showcase .search-trigger .st-txt {display:none}
  .csf-showcase .nav-link {padding:0 8px;font-size:12.5px}
  .csf-showcase .docs-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .csf-showcase .docs-meta-strip {grid-template-columns:repeat(2,1fr)}
}
@media(max-width:1100px){
  .csf-showcase .app-grid {grid-template-columns:178px minmax(0,1fr)}
  .csf-showcase .app-ai {display:none}
  .csf-showcase .gami-grid {grid-template-columns:1fr}
  .csf-showcase .sync-grid {grid-template-columns:1fr}
  .csf-showcase .mf-grid {grid-template-columns:repeat(2,1fr)}
  .csf-showcase .float-layer .fa-sync {top:-56px;right:-6px}
  .csf-showcase .float-layer .fa-ci {right:-8px}
}
@media(max-width:820px){
  .csf-showcase .ds-results {grid-template-columns:1fr}
}
@media(max-width:640px){
  .csf-showcase .nav-actions .search-trigger {display:none}
  .csf-showcase .hero-pill {font-size:11px;padding:5px 10px;gap:7px}
  .csf-showcase .hero-pill .pill-mono {font-size:10px}
  .csf-showcase .title-cn {font-size:clamp(21px,5.8vw,28px);letter-spacing:-.025em}
  .csf-showcase .kc-steps {gap:4px}
  .csf-showcase .kc-step {font-size:9.5px;padding:5px 2px}
  .csf-showcase .loop-steps-bar {padding:10px;gap:5px}
  .csf-showcase .k-tab {padding:5px 8px;font-size:11px}
  .csf-showcase .loop-card-body {padding:15px 14px;min-height:246px}
  .csf-showcase .lc-title {font-size:18px}
  .csf-showcase .srs-panel {padding:13px 14px}
  .csf-showcase .srs-flow {grid-template-columns:repeat(2,1fr)}
  .csf-showcase .storage-compare {grid-template-columns:1fr}
  .csf-showcase .src-row {grid-template-columns:86px 1fr 74px;font-size:10.5px;padding:5px 5px}
  .csf-showcase .g-card {padding:14px}
  .csf-showcase .mf-grid {grid-template-columns:1fr}
  .csf-showcase .docs-banner {padding:20px 18px}
  .csf-showcase .docs-logo-xl {width:44px;height:44px}
  .csf-showcase .docs-banner-l {gap:13px}
  .csf-showcase .docs-search-card {padding:12px}
  .csf-showcase .docs-grid {grid-template-columns:1fr}
  .csf-showcase .docs-meta-strip {grid-template-columns:1fr;padding:14px}
  .csf-showcase .modal-backdrop {padding:8vh 12px 24px}
  .csf-showcase .sm-foot {flex-wrap:wrap;gap:6px}
}

/* 微调工具规则（置于最后） */
.csf-showcase .batch-num b {font:inherit}
.csf-showcase .mt8 {margin-top:8px}
.csf-showcase .sm-esc {cursor:pointer}
.csf-showcase .gami-code {margin-top:0}
.csf-showcase .lh-count {font:12px var(--font-mono);color:var(--text-2);margin-left:6px}
.csf-showcase .lc-extra b {font-weight:510}
.csf-showcase .srs-note {margin-top:8px;font-size:10.5px;color:var(--dim);line-height:1.5}
.csf-showcase .gv-list-mini {display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-top:4px}
.csf-showcase .gv-mini {padding:7px 8px;border-radius:6px;background:rgba(255,255,255,.025);border:1px solid var(--line-soft);font-size:11px;color:var(--text-2)}
.csf-showcase .gv-mini b {display:block;font:11px var(--font-mono);color:#69c0ff}
.csf-showcase .gv-mini span {font-size:10px;color:var(--muted)}
@media(max-width:640px){.csf-showcase .gv-list-mini {grid-template-columns:1fr 1fr}}
.csf-showcase .note-link-row {margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}
.csf-showcase .f-card-flash {border-color:rgba(24,144,255,.7)!important;box-shadow:0 0 0 4px rgba(24,144,255,.14)!important;transition:box-shadow .3s,border-color .3s}
.csf-showcase .nw {white-space:nowrap}
.csf-showcase .kbd {white-space:nowrap;flex:none}
.csf-showcase .kc-step {white-space:nowrap}
.csf-showcase .hud-pill {white-space:nowrap}
.csf-showcase .mp-doc-grid {display:none}
@media(max-width:640px){
  .csf-showcase .nav-drop-wrap {display:none}
  .csf-showcase .nav-actions {gap:6px}
  .csf-showcase .nav-actions .btn-docs {padding:0 10px;font-size:12px;min-height:30px}
  .csf-showcase .menu-toggle {display:inline-flex}
  .csf-showcase .mp-doc-grid {display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:6px 0;padding:10px 4px 6px;border-top:1px solid var(--line-soft);border-bottom:1px solid var(--line-soft)}
  .csf-showcase .mobile-panel .mp-doc-grid a {padding:8px 4px;font-size:12px;justify-content:center}
}
.csf-showcase .tts-off-row {flex-wrap:wrap}
.csf-showcase .tts-off-row > div:first-child {min-width:0;flex:1 1 150px}
.csf-showcase .feat-visual, .csf-showcase .feat-copy, .csf-showcase .stage-card, .csf-showcase .g-card {min-width:0}
@media(max-width:1100px){
  .csf-showcase .feat-grid, .csf-showcase .feat-grid.flip {grid-template-columns:minmax(0,1fr)}
  .csf-showcase .loop-steps-bar {min-width:0}
}
@media(max-width:640px){
  .csf-showcase .app-grid {grid-template-columns:minmax(0,1fr);min-height:0}
  .csf-showcase .app-side {flex-direction:row}
}


/* 首页（showcase 布局）专属融合补丁：仅在 .csf-showcase 存在时生效 */
:root:has(.csf-showcase),
body:has(.csf-showcase) {
  background-color: #08090a !important;
  color-scheme: dark;
}
.csf-showcase {
  min-height: 100vh;
}
.csf-showcase .ds-item {
  color: inherit;
  text-decoration: none;
}

</style>
