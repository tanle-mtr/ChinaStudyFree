// Auto-generated showcase interaction engine — mounted inside layouts/showcase.vue.
// 所有定时器 / rAF / 全局监听器 / IntersectionObserver 均在组件卸载时精确清理，杜绝 SPA 切换泄漏。
import { DOCFULLTEXT_MAP } from './search-data'

export function mountShowcaseEngine(root, opts = {}) {
  if (!root) return () => {}

  const raw = {
    setTimeout: window.setTimeout,
    clearTimeout: window.clearTimeout,
    setInterval: window.setInterval,
    clearInterval: window.clearInterval,
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
    winAdd: window.addEventListener,
    docAdd: document.addEventListener,
    IO: window.IntersectionObserver,
  }
  const native = {
    setTimeout: raw.setTimeout.bind(window),
    clearTimeout: raw.clearTimeout.bind(window),
    setInterval: raw.setInterval.bind(window),
    clearInterval: raw.clearInterval.bind(window),
    requestAnimationFrame: raw.requestAnimationFrame.bind(window),
    cancelAnimationFrame: raw.cancelAnimationFrame.bind(window),
    winAdd: raw.winAdd.bind(window),
    docAdd: raw.docAdd.bind(document),
    IO: raw.IO,
  }

  const timers = new Set()
  const intervals = new Set()
  const rafs = new Set()
  const listeners = []
  const observers = new Set()

  const wrappedSetTimeout = function (fn, ms, ...rest) {
    const id = native.setTimeout(fn, ms, ...rest)
    timers.add(id)
    return id
  }
  const wrappedSetInterval = function (fn, ms, ...rest) {
    const id = native.setInterval(fn, ms, ...rest)
    intervals.add(id)
    return id
  }
  const wrappedRaf = function (fn) {
    const id = native.requestAnimationFrame(fn)
    rafs.add(id)
    return id
  }
  const wrappedWinAdd = function (type, fn, opts) {
    native.winAdd.call(window, type, fn, opts)
    listeners.push({ target: window, type, fn, opts })
  }
  const wrappedDocAdd = function (type, fn, opts) {
    native.docAdd.call(document, type, fn, opts)
    listeners.push({ target: document, type, fn, opts })
  }
  function WrappedIO(cb, opts) {
    const inst = new native.IO(cb, opts)
    observers.add(inst)
    return inst
  }

  window.setTimeout = wrappedSetTimeout
  window.setInterval = wrappedSetInterval
  window.requestAnimationFrame = wrappedRaf
  window.addEventListener = wrappedWinAdd
  document.addEventListener = wrappedDocAdd
  if (native.IO) window.IntersectionObserver = WrappedIO

  let disposed = false

  function cleanup() {
    if (disposed) return
    disposed = true
    timers.forEach((id) => native.clearTimeout(id))
    intervals.forEach((id) => native.clearInterval(id))
    rafs.forEach((id) => native.cancelAnimationFrame(id))
    timers.clear()
    intervals.clear()
    rafs.clear()
    listeners.forEach(({ target, type, fn, opts }) => {
      try { target.removeEventListener(type, fn, opts) } catch (_) {}
    })
    listeners.length = 0
    observers.forEach((o) => { try { o.disconnect() } catch (_) {} })
    observers.clear()

    if (window.setTimeout === wrappedSetTimeout) window.setTimeout = raw.setTimeout
    if (window.setInterval === wrappedSetInterval) window.setInterval = raw.setInterval
    if (window.requestAnimationFrame === wrappedRaf) window.requestAnimationFrame = raw.requestAnimationFrame
    if (window.addEventListener === wrappedWinAdd) window.addEventListener = raw.winAdd
    if (document.addEventListener === wrappedDocAdd) document.addEventListener = raw.docAdd
    if (window.IntersectionObserver === WrappedIO) window.IntersectionObserver = raw.IO

    document.body.style.overflow = ''
    document.body.classList.remove('calm-mode', 'motion-paused', 'page-ready')
    try { delete window.__CSF_DEMO__ } catch (_) { window.__CSF_DEMO__ = undefined }
  }

  // 页内锚点：smooth 滚动而不改 location.hash；站内路径：SPA 无刷新跳转
  root.addEventListener('click', (e) => {
    const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null
    if (!anchor) return
    const href = anchor.getAttribute('href') || ''
    if (href.startsWith('#')) {
      if (href.length < 2) return
      let target = null
      try { target = root.querySelector(href) } catch (_) { return }
      if (!target) return
      e.preventDefault()
      const calm = document.body.classList.contains('calm-mode') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
      try { window.history.replaceState(window.history.state, '', href) } catch (_) {}
      return
    }
    if (
      href.startsWith('/') && !href.startsWith('//')
      && !anchor.hasAttribute('target') && !anchor.hasAttribute('download')
      && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey
      && typeof opts.navigate === 'function'
    ) {
      e.preventDefault()
      opts.navigate(href)
    }
  })

  document.documentElement.classList.add('js')

  try {

"use strict";

/* ==========================================================================
   公共工具与全局动效状态
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const formatNum = (n, decimals = 0) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduceMotion = reduceMQ.matches;
let calmMode = false;

class TimerBag {
  constructor() {
    this.timeouts = new Set();
    this.rafs = new Set();
  }
  set(fn, ms) {
    const id = setTimeout(() => {
      this.timeouts.delete(id);
      fn();
    }, ms);
    this.timeouts.add(id);
    return id;
  }
  raf(fn) {
    const id = requestAnimationFrame((ts) => {
      this.rafs.delete(id);
      fn(ts);
    });
    this.rafs.add(id);
    return id;
  }
  clear() {
    this.timeouts.forEach(clearTimeout);
    this.rafs.forEach(cancelAnimationFrame);
    this.timeouts.clear();
    this.rafs.clear();
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

function animateNumber(targetEl, target, options = {}) {
  if (!targetEl) return;
  const decimals = options.decimals || 0;
  const duration = options.duration === undefined ? 1400 : options.duration;
  const from = options.from !== undefined ? options.from : (targetEl._curVal ?? 0);
  const bag = options.bag || null;
  const id = (targetEl._animId || 0) + 1;
  targetEl._animId = id;

  if (calmMode || duration <= 0) {
    targetEl._curVal = target;
    targetEl.textContent = formatNum(target, decimals);
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    if (targetEl._animId !== id) return;
    const p = clamp((now - start) / duration, 0, 1);
    const val = from + (target - from) * easeOutCubic(p);
    targetEl._curVal = val;
    targetEl.textContent = formatNum(val, decimals);
    if (p < 1) {
      if (bag) bag.raf(tick);
      else requestAnimationFrame(tick);
    } else {
      targetEl._curVal = target;
      targetEl.textContent = formatNum(target, decimals);
    }
  };
  if (bag) bag.raf(tick);
  else requestAnimationFrame(tick);
}

/* ==========================================================================
   5. 毛玻璃导航、平滑滚动、移动端菜单、文档站下拉、减少动态开关
   ========================================================================== */
const header = $('#site-header');
const menuToggle = $('#menu-toggle');
const docsDropWrap = $('#docs-drop-wrap');
const docsDropBtn = $('#docs-drop-btn');
const navSections = $$('[data-nav]');
let activeNavId = '';

function closeMenu() {
  if (!header) return;
  header.classList.remove('open');
  if (menuToggle) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '打开导航菜单');
  }
}

function closeDocsDrop() {
  if (!docsDropWrap || !docsDropBtn) return;
  docsDropWrap.classList.remove('open');
  docsDropBtn.setAttribute('aria-expanded', 'false');
}

if (docsDropBtn) {
  docsDropBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !docsDropWrap.classList.contains('open');
    docsDropWrap.classList.toggle('open', open);
    docsDropBtn.setAttribute('aria-expanded', String(open));
  });
  docsDropWrap.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeDocsDrop();
  });
}

function setActiveNav(id) {
  if (!id || id === activeNavId) return;
  activeNavId = id;
  $$('[data-nav-link]').forEach((link) => {
    const on = link.dataset.navLink === id;
    link.classList.toggle('active', on);
    if (on) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  $$('.rail-dot').forEach((dot) => {
    dot.classList.toggle('active', dot.dataset.target === '#' + id);
  });
}

function smoothToHash(hash, updateHistory = true) {
  const target = document.querySelector(hash);
  if (!target) return;
  const offset = header ? header.offsetHeight + 10 : 74;
  const y = target.id === 'hero' ? 0 : target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, y), behavior: (reduceMotion || calmMode) ? 'auto' : 'smooth' });
  if (updateHistory) {
    try { history.replaceState(null, '', hash); } catch (_) { /* file:// 忽略 */ }
  }
  setActiveNav(target.dataset.nav || hash.slice(1));
  closeMenu();
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || link.classList.contains('sr-only')) return;
  const href = link.getAttribute('href');
  if (!href || href === '#') return;
  e.preventDefault();
  smoothToHash(href);
});

document.addEventListener('click', (e) => {
  if (docsDropWrap && !docsDropWrap.contains(e.target)) closeDocsDrop();
  if (header && header.classList.contains('open') && !header.contains(e.target)) closeMenu();
});

if (menuToggle) {
  menuToggle.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
  });
}

$$('.rail-dot').forEach((dot) => {
  dot.addEventListener('click', () => smoothToHash(dot.dataset.target));
});

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

const copyClassBtn = $('#copy-class-btn');
if (copyClassBtn) {
  copyClassBtn.addEventListener('click', async () => {
    await copyText($('#class-code-txt').textContent.trim());
    copyClassBtn.textContent = '已复制';
    setTimeout(() => { copyClassBtn.textContent = '复制'; }, 1500);
  });
}

/* 滚动显现 */
const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      obs.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

$$('.reveal').forEach((node) => {
  if (reduceMotion) node.classList.add('in');
  else revealObserver.observe(node);
});

/* ==========================================================================
   与 Vercel 文档站融合的离线全文索引搜索（数据直接来自文档 Hub DOM）
   ========================================================================== */
const DOC_SNIPPETS = {
  '/guide/': '聪聪学堂是把开源公益项目 ChinaStudyFree 改造为四端统一的版本，并扩展到初中、高中、大学。完全免费、无广告、无内购，MIT 许可证。148 本互动教材，教材中心 1,886 本目录，13 个出版社。',
  '/guide/getting-started': 'Node.js 22、npm 9+；npm install 后必须先执行 npm run build:data 生成前端数据（否则页面因缺数据空白），再 npm run dev:web 访问 localhost:3000。AI 后端可选在 8787 端口运行。',
  '/guide/local-development': '生成多版本与覆盖缺口互动内容、校验 13,450 道题答案合法（答案∈选项、无重复选项、判断题答案合法）、生成教材覆盖率矩阵报告。',
  '/guide/faq': '完全免费没有会员订阅广告；不联网也能学教材课程教学卡；换设备可导出导入 JSON 或开启云同步；安卓 1.7 MB 因纯原生零 WebView；桌面点×最小化到托盘。',
  '/guide/privacy': '本地优先、可选联网、最小权限（安卓仅 INTERNET）、不追踪无埋点。本地进度存于 csf-progress-v1，清理离线缓存不会删除学习进度。同步码只存 SHA-256，GitHub 不存 access_token。',
  '/guide/performance': '首屏 HTML 约 26 KB；教材 JSON 与音频走 stale-while-revalidate；安卓 Data.java 用 LRU 只保留最近 12 本教材，主线程绝不解析大 JSON（曾因 125KB 主线程解析导致 35 秒白屏）。自动同步 2 秒防抖、安卓 5 秒节流。',
  '/guide/changelog': '版本变更记录：v3.7.7 数据安全与遗留 bug 清理；v3.7.6 云存档端到端验证与跨端错题修复；v3.7.5 GitHub 授权登录成为默认主路径。',
  '/features/': '功能总览：先教学后答题、多种题型、错题本+SRS、148 本多版本教材、491 段离线语音、经验宝石连胜联赛成就宝箱、AI 讲解（主动触发 Kilo/OpenCode 免费网关可自定义）、家长设置每日时长上限、JSON 存档备份、深色模式。',
  '/features/teaching-philosophy': '先翻四张教学卡：这是什么（核心概念）、记住这个（公式规律）、容易错（常见误区）、小妙招（记忆技巧）。覆盖率 100%（3,412/3,412），Web 与安卓共用 knowledge 数据，自绘矢量图标不用 emoji。',
  '/features/offline-audio': '491 段精选音频、约 5.1 MB（ChinaStudyFree-Offline-TTS.zip）。在线安装对 GitHub 原站与镜像并发测速选最快可跨域源，也支持本地 zip 安装。每写入 16 条让出主线程。Web 存 Service Worker /audio/，安卓存 offline-audio/。',
  '/features/cloud-sync': '两种身份：GitHub 授权登录（默认主路径，HttpOnly cookie）与同步码（6–64 位自设字符串，默认折叠备用）。变动后 2 秒防抖自动上传。乐观锁 updatedAt：冲突返回 409 提示先下载再上传。下载前 validateBackup 校验 BackupEnvelope v1。',
  '/features/class-report': '老师创建班级生成 6 位班级码（如 7R5H4B），学生输入加入。报告只有四个数字：已同步人数、平均经验、完成课程、累计星星，下方是每日 XP 汇总趋势。只返回聚合值，只有身份哈希，没有姓名头像。',
  '/features/gamification': '经济数值唯一事实源 economy.ts：答对 10 XP、全对+5、首次三星+5、周末与考试课×2；红心上限 5 每 5 分钟恢复 1 颗；护盾 200 宝石上限 2 周一补 1；联赛每组 16 人（1 玩家+15 bot）leagueSalt 确定性生成，青铜到大师六段位。',
  '/architecture/': 'Monorepo 架构：apps/web（Next.js 静态导出）、apps/server（Express AI 后端）、apps/desktop（Tauri）、apps/mobile 与 apps/native-android、packages/core 跨端纯 TS 核心。',
  '/architecture/four-platforms': '四端共用 apps/web/out。桌面 Tauri 内嵌 Node 服务与系统托盘，点×隐藏不退出，退出回收子进程；安卓交付形态为 apps/native-android 纯原生 Java 零 WebView；静态导出导航用硬跳转。',
  '/architecture/monorepo': 'npm workspaces 单仓多包结构：apps/ 下各端与 server、packages/core 共享判分与经济算法、scripts/ 内容生成与校验脚本。',
  '/architecture/ai-server': '统一在线 AI 后端 apps/server：/api/ai/quiz|explain|story|tts，LLM_BASE_URL 兼容 OpenAI 接口，三级 TTS（预生成 opus、CosyVoice、免费 EdgeTTS）。未配置 Key 返回 501 错误码优雅降级。',
  '/architecture/cloud-api': 'Cloudflare Workers + D1 公益后端 https://api.tanle.cc.cd：/api/health、GitHub OAuth start/callback/me/logout/bind、/api/snapshot（GET/POST/DELETE，expectedUpdatedAt 乐观锁）、/api/class 建班/join/mine/report。',
  '/build/': 'Web 静态导出、Tauri 桌面打包、移动端构建、Docker 镜像与发布流程总览。',
  '/build/web': 'npm run build:web 生成 apps/web/out 纯静态产物，可托管任意静态服务器；需先跑 build:data。',
  '/build/desktop': 'Tauri v2 桌面构建产出 Windows NSIS 安装包、MSI 与便携包，内嵌单文件 Node AI 服务（esbuild 打包，零 node_modules 依赖）。',
  '/build/mobile': '安卓纯原生在 apps/native-android 用 JDK 21 执行 ./gradlew assembleRelease 产出签名 APK（不能用 JDK 25）；iOS 用 Capacitor 6 同步 out/ 后在 macOS Xcode 归档。',
  '/build/docker': 'docker compose up --build 一键启动：镜像内串联 build:data → build:web → build:server，容器 :8787 同时托管静态站与 AI 接口。',
  '/build/release': '推送 v* tag 或手动触发 build-installers.yml 工作流，CI 自动产出 Windows、Android、iOS、Linux 与 Docker 产物并附 SHA256 校验和。',
  '/download/': '下载安卓原生 APK（约 1.7 MB）、离线语音包 zip（5.1 MB）、Windows NSIS/MSI/便携版、校园内网离线部署包。使用英文名资产并在安装前用 SHA256 校验文件完整性。',
  '/sponsor/': '项目完全免费公益，不设付费门槛。欢迎自愿微信打赏一杯咖啡（我的主页 → 打赏支持），也可提 Issue、提交 PR、点 Star 或反馈题目错误。',
  '/contributing/': '从 main 切 feat/ 或 fix/ 分支提交 PR，必须通过 CI（核心单测、全 workspace 类型检查、Lint、数据冒烟、密钥扫描）。涉及经济数值须在 PR 描述说明 golden-vectors.json 同步与双端测试结论。',
  '/contributing/code-style': '必须守住的代码规约：静态导出硬跳转、bookId 只用 ASCII 短标识、题目三定律、上游 id 可重复与增量覆盖写，禁用非 ASCII bookId。',
  '/contributing/golden-vector-tests': 'packages/core/spec/golden-vectors.json 是 Web（TS goldenVectors.test.ts）与 iOS（GoldenVectorTests.swift）共享的黄金测试向量，覆盖 9 个核心模块：联赛、每日任务、阅读、周目标、SRS、备份合并、经济、宝箱、判分。Swift 测试必须断言全部向量组。',
};

function buildDocIndex() {
  const map = new Map();
  $$('#docs-grid .d-card').forEach((card) => {
    const cat = card.dataset.cat || '文档';
    $$('.d-links a', card).forEach((a) => {
      const rawHref = a.getAttribute('href') || '';
      const u = new URL(rawHref, window.location.origin);
      if (!u.pathname.startsWith('/') || u.pathname.startsWith('/en/')) return;
      const normPath = u.pathname === '/' ? '/' : u.pathname.replace(/\/+$/, '');
      const span = a.querySelector('span');
      const title = span ? span.textContent.trim() : a.textContent.trim();
      const kw = ((a.dataset.keywords || '') + ' ' + cat).trim();
      if (map.has(normPath)) {
        const prev = map.get(normPath);
        if (!prev.keywords.includes(kw)) prev.keywords += ' ' + kw;
      } else {
        map.set(normPath, { title, url: normPath, path: normPath, cat, keywords: kw, snippet: DOC_SNIPPETS[normPath] || '' });
      }
    });
  });
  return Array.from(map.values());
}

const DOC_INDEX = buildDocIndex().map((d) => {
  const ft = DOCFULLTEXT_MAP[d.path] || DOCFULLTEXT_MAP[d.path + '/'];
  return {
    ...d,
    fullText: ft ? ft.text : (d.snippet || ''),
    headingsText: ft ? ft.headings.join(' ') : '',
    snippet: d.snippet || (ft ? ft.snippet : ''),
  };
});
const RECOMMEND_PATHS = [
  '/guide/getting-started',
  '/features/teaching-philosophy',
  '/features/gamification',
  '/features/offline-audio',
  '/features/cloud-sync',
  '/contributing/golden-vector-tests',
];

function searchDocs(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) {
    const list = RECOMMEND_PATHS.map((p) => DOC_INDEX.find((d) => d.path === p)).filter(Boolean);
    return list;
  }
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = [];
  DOC_INDEX.forEach((doc) => {
    const title = doc.title.toLowerCase();
    const kw = doc.keywords.toLowerCase();
    const sn = (doc.snippet || '').toLowerCase();
    const hd = (doc.headingsText || '').toLowerCase();
    const ft = (doc.fullText || '').toLowerCase();
    const pth = doc.path.toLowerCase();
    let score = 0;
    let matchedTerms = 0;
    terms.forEach((t) => {
      let s = 0;
      if (title === t) s += 50;
      else if (title.startsWith(t)) s += 30;
      else if (title.includes(t)) s += 20;
      if (hd.includes(t)) s += 16;
      if (kw.includes(t)) s += 8;
      if (ft.includes(t)) s += t.length >= 2 ? 10 : 5;
      if (sn.includes(t)) s += 3;
      if (pth.includes(t)) s += 6;
      if (s > 0) matchedTerms += 1;
      score += s;
    });
    if (matchedTerms === terms.length) {
      scored.push({ doc, score });
    } else if (terms.length > 1 && matchedTerms >= Math.ceil(terms.length * 0.5)) {
      scored.push({ doc, score: score * 0.45 });
    }
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.doc);
}

// 安全地把匹配词包进 <mark>，不拼接 HTML 字符串，防 XSS
function appendHighlighted(parent, text, query) {
  const terms = (query || '').trim().split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!terms.length) {
    parent.textContent = text;
    return;
  }
  const lower = text.toLowerCase();
  let i = 0;
  while (i < text.length) {
    let bestPos = -1;
    let bestTerm = '';
    terms.forEach((t) => {
      const pos = lower.indexOf(t.toLowerCase(), i);
      if (pos !== -1 && (bestPos === -1 || pos < bestPos)) {
        bestPos = pos;
        bestTerm = t;
      }
    });
    if (bestPos === -1) {
      parent.appendChild(document.createTextNode(text.slice(i)));
      break;
    }
    if (bestPos > i) parent.appendChild(document.createTextNode(text.slice(i, bestPos)));
    const mk = document.createElement('mark');
    mk.textContent = text.slice(bestPos, bestPos + bestTerm.length);
    parent.appendChild(mk);
    i = bestPos + bestTerm.length;
  }
}

function extractSnippet(doc, query) {
  const q = (query || '').trim();
  const ft = doc.fullText || '';
  const terms = q.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length);
  if (terms.length && ft) {
    const lower = ft.toLowerCase();
    let bestPos = -1;
    for (const t of terms) {
      const pos = lower.indexOf(t.toLowerCase());
      if (pos !== -1 && (bestPos === -1 || pos < bestPos)) bestPos = pos;
    }
    if (bestPos !== -1) {
      const start = Math.max(0, bestPos - 26);
      const end = Math.min(ft.length, bestPos + 74);
      return (start > 0 ? '…' : '') + ft.slice(start, end) + (end < ft.length ? '…' : '');
    }
  }
  const base = doc.snippet || ft.slice(0, 96);
  return base.slice(0, 92) + (base.length > 92 ? '…' : '');
}

function goTo(url) {
  if (typeof opts.navigate === 'function') opts.navigate(url);
  else window.location.href = url;
}
function itemUrl(m) { return m.url; }

function makeSearchLink(item, query, extraClass) {
  const a = el('a', extraClass);
  a.href = item.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

// 内联文档 Hub 搜索
const inlineInput = $('#docs-inline-input');
const inlineResults = $('#ds-results');
const inlineCount = $('#ds-count');

function renderInlineResults(query) {
  if (!inlineResults || !inlineCount) return;
  const q = (query || '').trim();
  const matches = searchDocs(q);
  const shown = matches.slice(0, q ? 12 : 6);
  inlineCount.textContent = q ? `共找到 ${matches.length} 篇匹配章节${matches.length > shown.length ? `（显示前 ${shown.length} 篇）` : ''}` : '推荐章节（输入关键词筛选全部文档）';
  inlineResults.replaceChildren();

  if (!shown.length) {
    const empty = el('div', 'sync-status');
    empty.textContent = `没有找到与「${q}」相关的章节，换个关键词试试（如 SRS、金币/宝石、同步、打包、Docker）。`;
    inlineResults.appendChild(empty);
    return;
  }
  shown.forEach((item) => {
    const a = el('a', 'ds-item');
    a.href = item.url;
    const left = el('div');
    const b = el('b');
    appendHighlighted(b, item.title, q);
    const p = el('p');
    appendHighlighted(p, extractSnippet(item, q), q);
    left.append(b, p);
    a.append(left, el('span', 'ds-cat', item.cat));
    inlineResults.appendChild(a);
  });
}

if (inlineInput) {
  inlineInput.placeholder = `内联搜索全部 ${DOC_INDEX.length} 篇文档章节：试试 乐观锁 / SRS / 黄金向量 / 1.7 MB / Tauri / 红心…`;
  renderInlineResults('');
  inlineInput.addEventListener('input', () => renderInlineResults(inlineInput.value));
  inlineInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const m = searchDocs(inlineInput.value)[0];
      if (m) goTo(itemUrl(m));
    }
  });
}

// 搜索弹窗（Ctrl / Cmd + K）
const modalBackdrop = $('#search-modal-backdrop');
const modalInput = $('#sm-input');
const modalBody = $('#sm-body');
const modalCount = $('#sm-count');
const modalCloseBtn = $('#sm-close-btn');
let smMatches = [];
let smActive = 0;
let lastModalTrigger = null;

function openSearchModal(prefill = '') {
  if (!modalBackdrop) return;
  lastModalTrigger = document.activeElement;
  modalBackdrop.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (modalInput) {
    if (prefill) modalInput.value = prefill;
    modalInput.focus();
    modalInput.select();
  }
  renderModalResults(modalInput ? modalInput.value : '');
}

function closeSearchModal() {
  if (!modalBackdrop || !modalBackdrop.classList.contains('open')) return;
  modalBackdrop.classList.remove('open');
  document.body.style.overflow = '';
  if (lastModalTrigger && lastModalTrigger.focus) lastModalTrigger.focus({ preventScroll: true });
}

function renderModalResults(q) {
  if (!modalBody) return;
  smMatches = searchDocs(q);
  smActive = 0;
  modalBody.replaceChildren();
  if (modalCount) modalCount.textContent = `${q && q.trim() ? `匹配 ${smMatches.length} 篇` : `共收录 ${DOC_INDEX.length} 篇章节`} · 回车或点击直达章节`;

  if (!smMatches.length) {
    const d = el('div', 'sync-status');
    d.textContent = `没有找到匹配「${q}」的文档，试试更短的关键词（如「语音」「同步」「打包」「爱心/红心」）。`;
    modalBody.appendChild(d);
    return;
  }
  smMatches.forEach((item, idx) => {
    const b = el('button', 'sm-item' + (idx === smActive ? ' active' : ''));
    b.type = 'button';
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', idx === smActive ? 'true' : 'false');
    const left = el('div');
    const title = el('b');
    appendHighlighted(title, item.title, q);
    const p = el('p');
    appendHighlighted(p, extractSnippet(item, q), q);
    const smUrl = el('small', '', item.path === '/' ? '/' : item.path + ' · 站内直达');
    left.append(title, p, smUrl);
    b.append(left, el('span', 'sm-tag', item.cat));
    b.addEventListener('click', () => {
      closeSearchModal();
      goTo(item.url);
    });
    b.addEventListener('pointerenter', () => {
      smActive = idx;
      $$('.sm-item', modalBody).forEach((n, i) => n.classList.toggle('active', i === smActive));
    });
    modalBody.appendChild(b);
  });
}

function moveModalSelection(delta) {
  if (!smMatches.length || !modalBody) return;
  smActive = (smActive + delta + smMatches.length) % smMatches.length;
  const items = $$('.sm-item', modalBody);
  items.forEach((n, i) => {
    n.classList.toggle('active', i === smActive);
    n.setAttribute('aria-selected', i === smActive ? 'true' : 'false');
  });
  if (items[smActive]) items[smActive].scrollIntoView({ block: 'nearest' });
}

$$('.open-search-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (modalBackdrop && modalBackdrop.classList.contains('open')) {
      if (modalInput) modalInput.focus();
      return;
    }
    const inlineVal = inlineInput && document.activeElement === inlineInput ? inlineInput.value : '';
    openSearchModal(inlineVal);
  });
});
if (modalInput) modalInput.addEventListener('input', () => renderModalResults(modalInput.value));
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeSearchModal);
if (modalBackdrop) modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeSearchModal();
});

document.addEventListener('keydown', (e) => {
  const modalOpen = modalBackdrop && modalBackdrop.classList.contains('open');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (modalOpen) closeSearchModal();
    else openSearchModal();
    return;
  }
  if (e.key === 'Escape') {
    if (modalOpen) closeSearchModal();
    closeMenu();
    closeDocsDrop();
    return;
  }
  if (modalOpen) {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveModalSelection(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveModalSelection(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const item = smMatches[smActive];
      if (item) {
        closeSearchModal();
        goTo(item.url);
      }
    }
  }
});

/* ==========================================================================
   全局滚动帧与 Hero 3D 视差、减少动态按钮
   ========================================================================== */
const heroStage = $('#hero-stage');
const heroMockup = $('#hero-mockup');
let pointerX = 0;
let pointerY = 0;
let pageReady = false;
let scrollScheduled = false;

requestAnimationFrame(() => {
  pageReady = true;
  document.body.classList.add('page-ready');
});

function scheduleScrollFrame() {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(runScrollFrame);
}

function runScrollFrame() {
  scrollScheduled = false;
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  const vh = window.innerHeight || 800;
  const docH = document.documentElement.scrollHeight || 1;

  if (header) {
    header.classList.toggle('scrolled', y > 16);
    header.style.setProperty('--page-p', clamp(y / Math.max(1, docH - vh), 0, 1).toFixed(4));
  }

  let currentId = 'hero';
  const probe = vh * 0.34;
  navSections.forEach((sec) => {
    if (sec.getBoundingClientRect().top <= probe) currentId = sec.dataset.nav || sec.id;
  });
  if (y < 60) currentId = 'hero';
  if (y + vh >= docH - 24) currentId = 'docs';
  if (currentId !== activeNavId) setActiveNav(currentId);

  if (heroMockup && y < vh * 1.5) {
    if (reduceMotion || calmMode) {
      heroMockup.style.setProperty('--rx', '0deg');
      heroMockup.style.setProperty('--ry', '0deg');
    } else {
      const hp = clamp(y / Math.max(1, vh * 0.88), 0, 1);
      heroMockup.style.setProperty('--rx', (12 * (1 - hp) - pointerY * 6).toFixed(2) + 'deg');
      heroMockup.style.setProperty('--ry', (pointerX * 7).toFixed(2) + 'deg');
      const faSync = $('.fa-sync');
      const faOffline = $('.fa-offline');
      const faCi = $('.fa-ci');
      if (faSync) faSync.style.setProperty('--par', (-hp * 30).toFixed(1) + 'px');
      if (faOffline) faOffline.style.setProperty('--par', (-hp * 16).toFixed(1) + 'px');
      if (faCi) faCi.style.setProperty('--par', (-hp * 42).toFixed(1) + 'px');
    }
  }
}

window.addEventListener('scroll', scheduleScrollFrame, { passive: true });

if (heroStage && window.matchMedia('(pointer: fine)').matches) {
  heroStage.addEventListener('pointermove', (e) => {
    if (reduceMotion || calmMode) return;
    const r = heroStage.getBoundingClientRect();
    pointerX = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
    pointerY = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
    scheduleScrollFrame();
  });
  heroStage.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    scheduleScrollFrame();
  });
}

const motionBtn = $('#motion-toggle');
function syncMotionButton() {
  if (!motionBtn) return;
  document.body.classList.toggle('calm-mode', calmMode);
  motionBtn.setAttribute('aria-pressed', String(calmMode));
  motionBtn.title = calmMode ? '恢复滚动演示动画' : '切换为减少动态模式（立即展开全部内容）';
  motionBtn.setAttribute('aria-label', motionBtn.title);
  motionBtn.innerHTML = calmMode
    ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 13 8-13 8z"/></svg>'
    : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';
}

if (motionBtn) {
  syncMotionButton();
  motionBtn.addEventListener('click', () => {
    calmMode = !calmMode;
    syncMotionButton();
    if (calmMode) finishAllDemos();
    scheduleScrollFrame();
  });
}

const onReduceChange = (ev) => {
  reduceMotion = ev.matches;
  if (reduceMotion) {
    $$('.reveal').forEach((n) => n.classList.add('in'));
    pointerX = 0;
    pointerY = 0;
  }
  scheduleScrollFrame();
};
if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);
else if (reduceMQ.addListener) reduceMQ.addListener(onReduceChange);


// Auto-generated from real repository source files at commit 01a9d6ee
const CODE_FILES = {
  "xp": {
    "pr": "packages/core/src/economy.ts · xpForLesson 课程 XP（真实源码节选）",
    "jsonMode": false,
    "lines": [
      {
        "text": "// packages/core/src/economy.ts · 课程 XP 结算（仓库真实源码节选）"
      },
      {
        "text": "export const XP_PER_CORRECT = 10;",
        "note": {
          "sev": "唯一事实源",
          "title": "常量只写在一处，不允许组件写死数字",
          "body": "XP_PER_CORRECT、奖励加成与倍率统一在 economy.ts 声明。Web 直接引用；iOS Swift 按同一数值镜像，杜绝两端各自抄一份漂移。",
          "add": "Swift 侧常量必须与 TS 数值保持一致",
          "link": "/features/gamification",
          "linkLabel": "游戏化数值文档 ↗",
          "mark": "XP_PER_CORRECT"
        }
      },
      {
        "text": "export const PERFECT_XP_BONUS = 5;"
      },
      {
        "text": "export const FIRST_PERFECT_XP_BONUS = 5;"
      },
      {
        "text": "export const WEEKEND_XP_MULTIPLIER = 2;"
      },
      {
        "text": "export const EXAM_XP_MULTIPLIER = 2;"
      },
      {
        "text": ""
      },
      {
        "text": "export function xpForLesson(input: LessonXpInput): number {"
      },
      {
        "text": "  let xp = input.correctCount * XP_PER_CORRECT;",
        "note": {
          "sev": "基础公式",
          "title": "首答计分 + 零失误 + 首次三星",
          "body": "基础经验 = 首答答对题数 × 10；perfect（首答全对）加 5，firstPerfect（该课历史首次三星）再加 5。",
          "add": "10×10 + 5 + 5 = 110 XP（黄金向量 xp 第 3 条 expXp: 110）",
          "mark": "XP_PER_CORRECT"
        }
      },
      {
        "text": "  if (input.perfect) xp += PERFECT_XP_BONUS;"
      },
      {
        "text": "  if (input.firstPerfect) xp += FIRST_PERFECT_XP_BONUS;"
      },
      {
        "text": "  if (input.isExam) xp *= EXAM_XP_MULTIPLIER;",
        "note": {
          "sev": "倍率可叠加",
          "title": "单元挑战 ×2 与周末 ×2 叠加为 ×4",
          "body": "先乘考试课倍率，再乘周末倍率（两者都是纯乘法，顺序不影响结果）。注意：倍率只放大 XP，下方宝石 drip 不参与翻倍。",
          "del": "误以为宝石也跟着周末翻倍",
          "add": "黄金向量 examXp：8 题 + 周末 + 考试课 → expXp = 320（而 10 题全对首三星周末 = 220）",
          "mark": "EXAM_XP_MULTIPLIER"
        }
      },
      {
        "text": "  if (input.isWeekend) xp *= WEEKEND_XP_MULTIPLIER;"
      },
      {
        "text": "  return xp;"
      },
      {
        "text": "}"
      }
    ],
    "gates": [
      "economy.ts 常量与公式单一事实源",
      "首答计分与 perfect 输入边界清晰",
      "TS goldenVectors.test.ts 双端通过",
      "考试课 / 周末倍率与宝石互不污染"
    ]
  },
  "gems": {
    "pr": "packages/core/src/economy.ts · lessonGemDrip 宝石 drip（真实源码节选）",
    "jsonMode": false,
    "lines": [
      {
        "text": "// packages/core/src/economy.ts · 每课宝石 drip（真实源码节选）"
      },
      {
        "text": "export const LESSON_GEM_BASE = 3;"
      },
      {
        "text": "export const LESSON_GEM_TWO_STAR_BONUS = 5;"
      },
      {
        "text": "export const LESSON_GEM_THREE_STAR_BONUS = 10;"
      },
      {
        "text": "export const FIRST_PERFECT_GEM_BONUS = 15;"
      },
      {
        "text": "export const DAILY_GOAL_BONUS = 20;"
      },
      {
        "text": ""
      },
      {
        "text": "export function lessonGemDrip(input: LessonGemDripInput): number {"
      },
      {
        "text": "  let gems = LESSON_GEM_BASE;"
      },
      {
        "text": "  if (input.stars === 3) gems += LESSON_GEM_THREE_STAR_BONUS;",
        "note": {
          "sev": "易错细节",
          "title": "三星 +10 替代二星 +5，不叠加",
          "body": "if / else if 分支保证只取最高星级档：3 星拿 10（替代 2 星的 5），加上基础 3 是 13 颗，不是 18 颗。",
          "del": "错误理解：3 + 5 + 10 = 18 宝石",
          "add": "正确：3 + 10 = 13 宝石（golden-vectors gemDrip 实测 expGems: 13）",
          "link": "/features/gamification",
          "linkLabel": "宝石与护盾文档 ↗",
          "mark": "LESSON_GEM_THREE_STAR_BONUS"
        }
      },
      {
        "text": "  else if (input.stars === 2) gems += LESSON_GEM_TWO_STAR_BONUS;"
      },
      {
        "text": "  if (input.isFirstPerfect) gems += FIRST_PERFECT_GEM_BONUS;"
      },
      {
        "text": "  if (input.crossedDailyGoal) gems += DAILY_GOAL_BONUS;",
        "note": {
          "sev": "独立叠加",
          "title": "首次三星与跨每日目标独立累加",
          "body": "isFirstPerfect 与 crossedDailyGoal 是两个独立 if：在星级基础之上继续加 15 与 20，且只与「当日首次跨过每日目标」绑定一次。",
          "add": "13 + 15 = 28（页面默认试算值）；再跨每日目标 28 + 20 = 48",
          "mark": "DAILY_GOAL_BONUS"
        }
      },
      {
        "text": "  return gems;"
      },
      {
        "text": "}"
      }
    ],
    "gates": [
      "LESSON_GEM 常量集中管理",
      "if / else if 保证星级加成不叠加",
      "首次三星与跨目标独立累加",
      "Swift 镜像宝石 drip 逐字一致"
    ]
  },
  "vectors": {
    "pr": "packages/core/spec/golden-vectors.json · v1 跨端共享向量（真实数据节选）",
    "jsonMode": true,
    "lines": [
      {
        "text": "{"
      },
      {
        "text": "  \"stars\": ["
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"accuracy\": 0.749,"
      },
      {
        "text": "      \"expStars\": 1"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"accuracy\": 0.75,"
      },
      {
        "text": "      \"expStars\": 1"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"accuracy\": 0.799,"
      },
      {
        "text": "      \"expStars\": 1"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"accuracy\": 0.8,",
        "note": {
          "sev": "星级阈值",
          "title": "0.80 是二星线（由 0.75 上调对齐）",
          "body": "源码 TWO_STAR_ACCURACY = 0.8：0.799 仍是 1 星，0.8 进入 2 星。边界值专门写成测试向量，防止浮点比较或阈值不一致。",
          "add": "stars 向量组共 7 组：0.749 / 0.75 / 0.799 / 0.8 / 0.949 / 0.95 / 1.0",
          "mark": "0.8"
        }
      },
      {
        "text": "      \"expStars\": 2"
      },
      {
        "text": "    }"
      },
      {
        "text": "  ],"
      },
      {
        "text": "  \"xp\": ["
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"correctCount\": 8,"
      },
      {
        "text": "      \"perfect\": false,"
      },
      {
        "text": "      \"firstPerfect\": false,"
      },
      {
        "text": "      \"isWeekend\": false,"
      },
      {
        "text": "      \"expXp\": 80"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"correctCount\": 10,"
      },
      {
        "text": "      \"perfect\": true,"
      },
      {
        "text": "      \"firstPerfect\": false,"
      },
      {
        "text": "      \"isWeekend\": false,"
      },
      {
        "text": "      \"expXp\": 105"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"correctCount\": 10,"
      },
      {
        "text": "      \"perfect\": true,"
      },
      {
        "text": "      \"firstPerfect\": true,"
      },
      {
        "text": "      \"isWeekend\": false,"
      },
      {
        "text": "      \"expXp\": 110",
        "note": {
          "sev": "输入 → 输出",
          "title": "输入参数固定，两端各自断言 expXp",
          "body": "上面输入 correctCount 10、perfect true、firstPerfect true、isWeekend false，TS 与 Swift 各自跑 xpForLesson 后都必须等于 110。",
          "link": "/contributing/golden-vector-tests",
          "linkLabel": "黄金向量测试规约 ↗",
          "mark": "110"
        }
      },
      {
        "text": "    }"
      },
      {
        "text": "  ],"
      },
      {
        "text": "  \"gemDrip\": ["
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"stars\": 1,"
      },
      {
        "text": "      \"isFirstPerfect\": false,"
      },
      {
        "text": "      \"crossedDailyGoal\": false,"
      },
      {
        "text": "      \"expGems\": 3"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"stars\": 2,"
      },
      {
        "text": "      \"isFirstPerfect\": false,"
      },
      {
        "text": "      \"crossedDailyGoal\": false,"
      },
      {
        "text": "      \"expGems\": 8"
      },
      {
        "text": "    }"
      },
      {
        "text": "  ],"
      },
      {
        "text": "  \"srsReview\": ["
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"box\": 1,"
      },
      {
        "text": "      \"isCorrect\": true,"
      },
      {
        "text": "      \"expBox\": 2,"
      },
      {
        "text": "      \"expIntervalDays\": 1"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"box\": 2,"
      },
      {
        "text": "      \"isCorrect\": true,"
      },
      {
        "text": "      \"expBox\": 3,"
      },
      {
        "text": "      \"expIntervalDays\": 3",
        "note": {
          "sev": "SRS 同源",
          "title": "错题本复习间隔也由黄金向量锁死",
          "body": "box 1 答对升 box 2、间隔 1 天；box 2 答对升 box 3、间隔 3 天（本行）；box 3 答对保持 box 3、间隔 7 天；答错退回 box 1、间隔 0。",
          "add": "页面上方/第一模块的 SRS 模拟器即按此规则运行",
          "link": "/features/teaching-philosophy",
          "linkLabel": "错题本与学习闭环 ↗",
          "mark": "expIntervalDays"
        }
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"box\": 3,"
      },
      {
        "text": "      \"isCorrect\": true,"
      },
      {
        "text": "      \"expBox\": 3,"
      },
      {
        "text": "      \"expIntervalDays\": 7"
      },
      {
        "text": "    },"
      },
      {
        "text": "    {"
      },
      {
        "text": "      \"box\": 2,"
      },
      {
        "text": "      \"isCorrect\": false,"
      },
      {
        "text": "      \"expBox\": 1,"
      },
      {
        "text": "      \"expIntervalDays\": 0"
      },
      {
        "text": "    }"
      },
      {
        "text": "  ]"
      },
      {
        "text": "}"
      }
    ],
    "gates": [
      "golden-vectors.json 版本与仓库同步",
      "Swift 常量、名池顺序、取模同构",
      "TS 端 goldenVectors.test 全组断言",
      "Swift GoldenVectorTests.swift 不漏组"
    ]
  }
};

const GOLDEN_VECTORS = {
  "stars": [
    {
      "accuracy": 0.749,
      "expStars": 1
    },
    {
      "accuracy": 0.75,
      "expStars": 1
    },
    {
      "accuracy": 0.799,
      "expStars": 1
    },
    {
      "accuracy": 0.8,
      "expStars": 2
    },
    {
      "accuracy": 0.949,
      "expStars": 2
    },
    {
      "accuracy": 0.95,
      "expStars": 3
    },
    {
      "accuracy": 1.0,
      "expStars": 3
    }
  ],
  "xp": [
    {
      "correctCount": 8,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": false,
      "expXp": 80
    },
    {
      "correctCount": 10,
      "perfect": true,
      "firstPerfect": false,
      "isWeekend": false,
      "expXp": 105
    },
    {
      "correctCount": 10,
      "perfect": true,
      "firstPerfect": true,
      "isWeekend": false,
      "expXp": 110
    },
    {
      "correctCount": 10,
      "perfect": true,
      "firstPerfect": true,
      "isWeekend": true,
      "expXp": 220
    },
    {
      "correctCount": 5,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": true,
      "expXp": 100
    },
    {
      "correctCount": 0,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": true,
      "expXp": 0
    },
    {
      "correctCount": 7,
      "perfect": false,
      "firstPerfect": true,
      "isWeekend": false,
      "expXp": 75
    }
  ],
  "examXp": [
    {
      "$case": "普通课不受影响",
      "correctCount": 8,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": false,
      "isExam": false,
      "expXp": 80
    },
    {
      "$case": "单元挑战 ×2",
      "correctCount": 8,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": false,
      "isExam": true,
      "expXp": 160
    },
    {
      "$case": "单元挑战 + 周末叠加 ×4",
      "correctCount": 8,
      "perfect": false,
      "firstPerfect": false,
      "isWeekend": true,
      "isExam": true,
      "expXp": 320
    },
    {
      "$case": "单元挑战 + 零失误 + 首次三星",
      "correctCount": 10,
      "perfect": true,
      "firstPerfect": true,
      "isWeekend": false,
      "isExam": true,
      "expXp": 220
    }
  ],
  "gemDrip": [
    {
      "stars": 1,
      "isFirstPerfect": false,
      "crossedDailyGoal": false,
      "expGems": 3
    },
    {
      "stars": 2,
      "isFirstPerfect": false,
      "crossedDailyGoal": false,
      "expGems": 8
    },
    {
      "stars": 3,
      "isFirstPerfect": false,
      "crossedDailyGoal": false,
      "expGems": 13
    },
    {
      "stars": 3,
      "isFirstPerfect": true,
      "crossedDailyGoal": false,
      "expGems": 28
    },
    {
      "stars": 3,
      "isFirstPerfect": true,
      "crossedDailyGoal": true,
      "expGems": 48
    },
    {
      "stars": 1,
      "isFirstPerfect": false,
      "crossedDailyGoal": true,
      "expGems": 23
    }
  ]
};


/* ==========================================================================
   图标模板（自绘矢量，遵循文档约定不用 emoji 充当图标）
   ========================================================================== */
const ICO = {
  book: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M12 5v14"/></svg>',
  formula: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 17h14M8 12h8"/></svg>',
  warn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/></svg>',
  bulb: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.8.6 1.5 1.3 1.5 2.1h4c0-.8.7-1.5 1.5-2.1A6 6 0 0 0 12 3z"/></svg>',
  lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
};

/* ==========================================================================
   Hero：先教学后答题微缩模型（四卡 + 解锁练习 + XP 实时反馈）
   ========================================================================== */
const HERO_CARDS = [
  {
    tag: '教学卡 1 / 4 · 核心概念', title: '分数除法到底在问什么？', icon: 'book',
    desc: '除以一个分数，就是问「被除数里面包含几个这样的分数单位」。先把画面想明白，不用急着背口诀。',
    extra: '<div>½ 里面有几个 ¼？把半张纸画成 4 小格，答案就自己冒出来了。</div>',
  },
  {
    tag: '教学卡 2 / 4 · 公式与规律', title: '记住这个：除以一个数 = 乘它的倒数', icon: 'formula',
    desc: '除以一个不为 0 的数，可以改写成乘它的倒数。遇到分数时「翻转除数」就来自这个道理。',
    extra: '<div class="formula-line"><span>½ ÷ ¼ = ½ × 4</span><b>= 2</b></div>',
  },
  {
    tag: '教学卡 3 / 4 · 常见误区', title: '容易错：别把被除数也一起翻转', icon: 'warn',
    desc: '只翻转除数、同时把「÷」改成「×」。被除数保持不变，这是最常见的失分点。',
    extra: '<div class="vs-two"><div class="vs-box bad">✗ 错：½ ÷ ¼ = 2/1 × 4/1</div><div class="vs-box good">✓ 对：½ ÷ ¼ = ½ × 4/1 = 2</div></div>',
  },
  {
    tag: '教学卡 4 / 4 · 记忆技巧', title: '小妙招：拿不准就画四小格', icon: 'bulb',
    desc: '把单位「1」平分成 4 格，半张纸占 2 格；每 1 格就是 ¼，数一数半张纸里有几格就装几份。',
    extra: '<div class="frac-mini"><i class="f">¼</i><i class="f">¼</i><i>¼</i><i>¼</i></div>',
  },
];

const heroBag = new TimerBag();
let heroCardIdx = 0;
let heroSeen = new Set([0]);
let heroUserTouched = false;
let heroQuizOpen = false;
let heroQuizAnswered = false;
let heroXp = 1280;

function renderHeroCardUI() {
  const c = HERO_CARDS[heroCardIdx];
  const box = $('#hero-kcard-inner');
  if (box) {
    box.classList.add('out');
    setTimeout(() => {
      box.innerHTML = `
        <div class="kc-head">
          <span class="kc-icon">${ICO[c.icon]}</span>
          <div><div class="kc-kicker">${c.tag}</div><div class="kc-title-sm">${c.title}</div></div>
        </div>
        <p class="kc-desc">${c.desc}</p>
        <div class="kc-visual">${c.extra}</div>`;
      box.classList.remove('out');
    }, calmMode ? 0 : 120);
  }
  $$('#hero-kc-steps .kc-step').forEach((s, i) => {
    s.classList.toggle('on', i === heroCardIdx);
    s.classList.toggle('done', heroSeen.has(i) && i !== heroCardIdx);
  });
  const allSeen = heroSeen.size === 4;
  const hint = $('#hero-lock-hint');
  const btn = $('#hero-next-card');
  if (heroQuizOpen) {
    if (hint) { hint.className = 'lock-hint ok'; hint.textContent = '练习已解锁 · 四张教学卡全部完成 ✓'; }
    if (btn) btn.textContent = '再看一遍教学卡';
  } else if (allSeen) {
    if (hint) { hint.className = 'lock-hint ok'; hint.textContent = '4 张教学卡已翻完 · 练习即将解锁'; }
    if (btn) btn.textContent = '解锁并作答';
  } else {
    if (hint) { hint.className = 'lock-hint'; hint.textContent = `翻完 4 张教学卡解锁练习（已看 ${heroSeen.size} / 4）`; }
    if (btn) btn.textContent = heroCardIdx === 3 ? '下一张' : '下一张教学卡';
  }
}

function heroAdvance() {
  heroBag.clear();
  heroUserTouched = true;
  if (heroQuizOpen) {
    heroQuizOpen = false;
    heroQuizAnswered = false;
    heroSeen = new Set([0]);
    heroCardIdx = 0;
    const q = $('#hero-quiz');
    if (q) q.hidden = true;
    renderHeroCardUI();
    return;
  }
  heroSeen.add(heroCardIdx);
  if (heroSeen.size === 4 && heroCardIdx === 3) {
    heroQuizOpen = true;
    const q = $('#hero-quiz');
    if (q) q.hidden = false;
    renderHeroCardUI();
    return;
  }
  heroCardIdx = (heroCardIdx + 1) % 4;
  heroSeen.add(heroCardIdx);
  renderHeroCardUI();
}

const heroNextBtn = $('#hero-next-card');
if (heroNextBtn) heroNextBtn.addEventListener('click', heroAdvance);

$$('[data-hero-ans]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const ok = btn.dataset.heroAns === '1';
    $$('[data-hero-ans]').forEach((b) => b.classList.remove('correct', 'wrong'));
    btn.classList.add(ok ? 'correct' : 'wrong');
    const fb = $('#hero-quiz-fb');
    if (fb) {
      fb.className = 'quiz-fb ' + (ok ? 'ok' : 'no');
      fb.textContent = ok
        ? '回答正确！¾ 里包含 3 个 ¼，所以是 3 份。获得基础 XP +10（若全对再 +5）'
        : '立即解析：¾ 占 3 小格，每 ¼ 是 1 格 → 3 份。这道题已自动加入本机错题本（SRS Box 1）。';
    }
    if (ok && !heroQuizAnswered) {
      heroQuizAnswered = true;
      const prev = heroXp;
      heroXp += 15;
      const xpEl = $('#hero-hud-xp');
      if (xpEl) {
        xpEl._curVal = prev;
        animateNumber(xpEl, heroXp, { duration: 700, from: prev });
      }
    }
  });
});

if (!calmMode) {
  heroBag.set(() => {
    if (!heroUserTouched && !heroQuizOpen) {
      heroCardIdx = 1;
      heroSeen.add(1);
      renderHeroCardUI();
    }
  }, 2600);
}

/* ==========================================================================
   功能 1：学习闭环（四卡自动翻阅 → 解锁练习）+ SRS 间隔重复状态机
   ========================================================================== */
const LOOP_CARDS = [
  {
    badge: '教学卡 1 / 4 · 这是什么（核心概念）', title: '分数除法在算什么？',
    desc: '一句话讲清：已知「几份合起来是多少」，反过来问「一共有几份」。½ ÷ ¼ 就是问半块里有几个四分之一块。',
    extra: '<div class="lc-quote">先记住问题本身：求「包含几个除数」，而不是先把数字翻来翻去。</div>',
  },
  {
    badge: '教学卡 2 / 4 · 记住这个（公式规律）', title: '规律：除法变乘法，除数取倒数',
    desc: '除以一个不为 0 的分数，等于乘它的倒数。分子分母对调的是除数，被除数原封不动。',
    extra: '<div class="formula-line"><span>¾ ÷ ¼ = ¾ × 4/1 = 3</span><b>× 它的倒数</b></div>',
  },
  {
    badge: '教学卡 3 / 4 · 容易错（常见误区）', title: '两大高频坑，提前避开',
    desc: '① 把除号改成乘号却忘了翻转除数；② 两个分数一起翻转。检查时盯住「除数」两个字。',
    extra: '<div class="vs-two"><div class="vs-box bad">✗ ½ ÷ ¼ = ½ × ¼（忘翻转）</div><div class="vs-box good">✓ ½ ÷ ¼ = ½ × 4 = 2</div></div>',
  },
  {
    badge: '教学卡 4 / 4 · 小妙招（速算技巧）', title: '画图格法，十秒自检',
    desc: '把整条纸带分成 4 小格：¾ 涂 3 格，每 ¼ 是一格。3 格里正好有 3 个一格 → 答案就是 3。',
    extra: '<div class="frac-mini"><i class="f">¼</i><i class="f">¼</i><i class="f">¼</i><i>¼</i></div>',
  },
];

const loopBag = new TimerBag();
let loopRunId = 0;
let loopIdx = 0;
let loopSeen = new Set();
let loopUnlocked = false;
let loopPlayed = false;

function updateLoopChrome() {
  $$('#loop-tabs .k-tab').forEach((tab, i) => {
    tab.classList.toggle('on', i === loopIdx);
    tab.classList.toggle('done', loopSeen.has(i) && i !== loopIdx);
  });
  const hint = $('#loop-lock-hint');
  const btn = $('#loop-action-btn');
  if (loopUnlocked) {
    if (hint) { hint.className = 'lock-hint ok'; hint.textContent = '4 张教学卡已看完 · 练习已解锁 ✓'; }
    if (btn) btn.textContent = '直接作答 →';
  } else {
    if (hint) { hint.className = 'lock-hint'; hint.textContent = `练习未解锁 · 已看 ${loopSeen.size} / 4 张教学卡`; }
    if (btn) btn.textContent = loopSeen.size === 4 ? '解锁练习' : '下一张教学卡';
  }
}

function showLoopCard(i, markSeen = true) {
  loopIdx = i;
  if (markSeen) loopSeen.add(i);
  const c = LOOP_CARDS[i];
  const box = $('#loop-card-inner');
  if (box) {
    box.classList.add('out');
    setTimeout(() => {
      box.innerHTML = `
        <span class="lc-badge">${c.badge}</span>
        <h3 class="lc-title">${c.title}</h3>
        <p class="lc-desc">${c.desc}</p>
        <div class="lc-extra">${c.extra}</div>`;
      box.classList.remove('out');
    }, calmMode ? 0 : 120);
  }
  updateLoopChrome();
}

function unlockLoopPractice() {
  loopUnlocked = true;
  const p = $('#loop-practice');
  if (p) p.hidden = false;
  updateLoopChrome();
  const shell = $('#loop-shell');
  if (shell && !calmMode) {
    shell.classList.add('f-card-flash');
    loopBag.set(() => shell.classList.remove('f-card-flash'), 900);
  }
}

function playLoopDemo() {
  loopBag.clear();
  loopPlayed = true;
  const runId = ++loopRunId;
  loopSeen = new Set();
  loopUnlocked = false;
  const p = $('#loop-practice');
  if (p) p.hidden = true;
  $$('.lp-opt').forEach((b) => b.classList.remove('correct', 'wrong'));
  const fb = $('#loop-fb');
  if (fb) { fb.className = 'lp-fb'; fb.textContent = '凭刚才四张卡里的规律，选出答案。'; }

  if (calmMode) {
    loopSeen = new Set([0, 1, 2, 3]);
    showLoopCard(0, true);
    unlockLoopPractice();
    return;
  }

  [0, 1, 2, 3].forEach((stepIdx) => {
    loopBag.set(() => {
      if (runId !== loopRunId) return;
      showLoopCard(stepIdx, true);
      if (stepIdx === 3) unlockLoopPractice();
    }, 260 + stepIdx * 1050);
  });
}

$$('#loop-tabs .k-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    loopBag.clear();
    loopRunId++;
    showLoopCard(Number(tab.dataset.kstep), true);
    if (loopSeen.size === 4 && !loopUnlocked) unlockLoopPractice();
  });
});

const loopActionBtn = $('#loop-action-btn');
if (loopActionBtn) {
  loopActionBtn.addEventListener('click', () => {
    if (loopUnlocked) {
      const p = $('#loop-practice');
      if (p) p.scrollIntoView({ behavior: (reduceMotion || calmMode) ? 'auto' : 'smooth', block: 'nearest' });
      const firstOpt = $('.lp-opt');
      if (firstOpt) firstOpt.focus({ preventScroll: true });
      return;
    }
    const nextIdx = (loopIdx + 1) % 4;
    loopSeen.add(nextIdx);
    showLoopCard(nextIdx, true);
    if (loopSeen.size === 4) unlockLoopPractice();
  });
}

$$('.lp-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    const ok = btn.dataset.ok === '1';
    $$('.lp-opt').forEach((b) => b.classList.remove('correct', 'wrong'));
    btn.classList.add(ok ? 'correct' : 'wrong');
    const fb = $('#loop-fb');
    if (fb) {
      fb.className = 'lp-fb ' + (ok ? 'ok' : 'no');
      fb.textContent = ok
        ? '答对！¾ 里有 3 个 ¼，所以是 3 份。首答正确 +10 XP，若整课零失误再得全对奖励。'
        : '解析：¾ 涂 3 小格，每格是 ¼，共装 3 份。这道题已自动加入下方错题本（Box 1）。';
    }
    if (!ok) resetSrsToBox1('已自动收录这道错题：进入 SRS Box 1，当天重新复习');
  });
});

const loopReplayBtn = $('#loop-replay');
if (loopReplayBtn) loopReplayBtn.addEventListener('click', playLoopDemo);

const loopIO = new IntersectionObserver((entries, obs) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { playLoopDemo(); obs.unobserve(e.target); }
  });
}, { threshold: 0.25 });
if ($('#loop-shell')) loopIO.observe($('#loop-shell'));

// SRS 状态机（严格对应 golden-vectors.json 的 srsReview 与 srsGraduation）
let srsBox = 1;
let srsCorrect = 0;
let srsGrad = false;

function isSrsGraduated(box, correctCount) {
  return box >= 3 && correctCount >= 2;
}

function renderSrs(customText) {
  $$('#srs-flow .srs-box').forEach((node) => {
    const key = node.dataset.sbox;
    const isGradTarget = key === 'grad';
    node.classList.toggle('on', !isGradTarget && Number(key) === srsBox);
    node.classList.toggle('grad-on', isGradTarget && srsGrad);
  });
  const st = $('#srs-status');
  if (st) {
    st.textContent = customText || (srsGrad
      ? `已毕业 graduated · box = ${srsBox} · 答对计数 ${srsCorrect}`
      : `box = ${srsBox} · correctCount = ${srsCorrect}`);
  }
}

function resetSrsToBox1(msg) {
  srsBox = 1;
  srsCorrect = 0;
  srsGrad = false;
  renderSrs(msg || '答错 → 退回 box = 1，间隔 0（当天重新复习）');
}

const srsRightBtn = $('#srs-right');
const srsWrongBtn = $('#srs-wrong');
if (srsRightBtn) {
  srsRightBtn.addEventListener('click', () => {
    if (srsGrad) {
      renderSrs('该题已满足毕业条件，不再进入 due 复习队列（点「复习答错」可重置演示）');
      return;
    }
    const oldBox = srsBox;
    const interval = oldBox === 1 ? 1 : oldBox === 2 ? 3 : 7;
    srsCorrect += 1;
    srsBox = Math.min(3, oldBox + 1);
    srsGrad = isSrsGraduated(srsBox, srsCorrect);
    renderSrs(srsGrad
      ? `Box ${oldBox} 答对（间隔 ${interval} 天）→ box=${srsBox} 且累计答对 ${srsCorrect}，判定毕业 ✓`
      : `Box ${oldBox} 答对 → 升入 box ${srsBox}，下次间隔 ${interval} 天`);
  });
}
if (srsWrongBtn) {
  srsWrongBtn.addEventListener('click', () => resetSrsToBox1());
}
renderSrs();

/* ==========================================================================
   功能 2A：真实 economy.ts 公式 + 试算器 + 黄金向量自检 + 红心连胜模拟
   ========================================================================== */
const XP_PER_CORRECT = 10;
const PERFECT_XP_BONUS = 5;
const FIRST_PERFECT_XP_BONUS = 5;
const WEEKEND_XP_MULTIPLIER = 2;
const EXAM_XP_MULTIPLIER = 2;
const LESSON_GEM_BASE = 3;
const LESSON_GEM_TWO_STAR_BONUS = 5;
const LESSON_GEM_THREE_STAR_BONUS = 10;
const FIRST_PERFECT_GEM_BONUS = 15;
const DAILY_GOAL_BONUS = 20;
const MAX_HEARTS = 5;
const REVIEW_HEART_REWARD = 1;
const REVIEW_HEART_MIN_CORRECT = 5;

function starsFromAccuracy(accuracy) {
  if (accuracy >= 0.95) return 3;
  if (accuracy >= 0.8) return 2;
  return 1;
}

function xpForLesson(input) {
  let xp = input.correctCount * XP_PER_CORRECT;
  if (input.perfect) xp += PERFECT_XP_BONUS;
  if (input.firstPerfect) xp += FIRST_PERFECT_XP_BONUS;
  if (input.isExam) xp *= EXAM_XP_MULTIPLIER;
  if (input.isWeekend) xp *= WEEKEND_XP_MULTIPLIER;
  return xp;
}

function lessonGemDrip(input) {
  let gems = LESSON_GEM_BASE;
  if (input.stars === 3) gems += LESSON_GEM_THREE_STAR_BONUS;
  else if (input.stars === 2) gems += LESSON_GEM_TWO_STAR_BONUS;
  if (input.isFirstPerfect) gems += FIRST_PERFECT_GEM_BONUS;
  if (input.crossedDailyGoal) gems += DAILY_GOAL_BONUS;
  return gems;
}

function reviewHeartReward(correctCount, hearts) {
  if (correctCount < REVIEW_HEART_MIN_CORRECT) return 0;
  return Math.min(REVIEW_HEART_REWARD, Math.max(0, MAX_HEARTS - hearts));
}

function advanceStreak(input) {
  const { streak, freezes, gapDays, isMonday } = input;
  const MAX_FREEZES = 2;
  if (gapDays <= 0) return { streak, freezes, freezesConsumed: 0 };
  if (gapDays === 1) {
    const topped = isMonday && freezes < MAX_FREEZES ? freezes + 1 : freezes;
    return { streak: streak + 1, freezes: topped, freezesConsumed: 0 };
  }
  const missed = gapDays - 1;
  if (freezes >= missed) return { streak: streak + 1, freezes: freezes - missed, freezesConsumed: missed };
  return { streak: 1, freezes, freezesConsumed: 0 };
}

const calcState = { correctCount: 10, perfect: true, firstPerfect: true, isWeekend: false, isExam: false, crossedDailyGoal: false };

function updateCalcUI() {
  const c = calcState.correctCount;
  const accuracy = c / 10;
  const stars = starsFromAccuracy(accuracy);
  const xpInput = { correctCount: c, perfect: calcState.perfect, firstPerfect: calcState.firstPerfect, isWeekend: calcState.isWeekend, isExam: calcState.isExam };
  const xpBase = c * 10 + (calcState.perfect ? 5 : 0) + (calcState.firstPerfect ? 5 : 0);
  const xp = xpForLesson(xpInput);
  const gems = lessonGemDrip({ stars, isFirstPerfect: calcState.firstPerfect, crossedDailyGoal: calcState.crossedDailyGoal });

  $('#calc-correct-val').textContent = String(c);
  $('#calc-xp').textContent = formatNum(xp);
  $('#calc-gems').textContent = formatNum(gems);
  const starsBox = $('#calc-stars');
  if (starsBox) {
    $$('svg', starsBox).forEach((s, i) => s.classList.toggle('on', i < stars));
    starsBox.setAttribute('aria-label', stars + ' 星');
  }
  $$('#calc-switches .switch-pill').forEach((btn) => {
    const on = Boolean(calcState[btn.dataset.cflag]);
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  });

  let mult = '';
  if (calcState.isExam) mult += ' ×2(挑战)';
  if (calcState.isWeekend) mult += ' ×2(周末)';
  const gemParts = ['3', stars === 3 ? '10(三星)' : stars === 2 ? '5(二星)' : '0(一星)'];
  if (calcState.firstPerfect) gemParts.push('15');
  if (calcState.crossedDailyGoal) gemParts.push('20');
  $('#calc-break').textContent = `XP：(${xpBase})${mult || ''} = ${xp} · 宝石：${gemParts.join(' + ')} = ${gems}${calcState.firstPerfect && stars !== 3 ? '（首三星奖励与当次星级无关）' : ''}`;
}

const calcRange = $('#calc-correct');
if (calcRange) {
  calcRange.addEventListener('input', () => {
    calcState.correctCount = Number(calcRange.value);
    calcState.perfect = calcState.correctCount === 10;
    updateCalcUI();
  });
}
$$('#calc-switches .switch-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    const k = btn.dataset.cflag;
    calcState[k] = !calcState[k];
    updateCalcUI();
  });
});
updateCalcUI();

function computeGoldenResults() {
  const out = [];
  GOLDEN_VECTORS.stars.forEach((v) => out.push(starsFromAccuracy(v.accuracy) === v.expStars));
  GOLDEN_VECTORS.xp.forEach((v) => out.push(xpForLesson({
    correctCount: v.correctCount, perfect: v.perfect, firstPerfect: v.firstPerfect, isWeekend: v.isWeekend, isExam: false,
  }) === v.expXp));
  GOLDEN_VECTORS.examXp.forEach((v) => out.push(xpForLesson({
    correctCount: v.correctCount, perfect: v.perfect, firstPerfect: v.firstPerfect, isWeekend: v.isWeekend, isExam: v.isExam,
  }) === v.expXp));
  GOLDEN_VECTORS.gemDrip.forEach((v) => out.push(lessonGemDrip({
    stars: v.stars, isFirstPerfect: v.isFirstPerfect, crossedDailyGoal: v.crossedDailyGoal,
  }) === v.expGems));
  return out;
}

const TOTAL_VECTORS = computeGoldenResults().length;
let gvPassCount = 0;
const gvBag = new TimerBag();
let gvTimerId = null;

function runGoldenVectorsSelfTest() {
  const badge = $('#gv-badge');
  const results = computeGoldenResults();
  const passed = results.filter(Boolean).length;
  gvPassCount = passed;
  gvBag.clear();
  if (gvTimerId) clearInterval(gvTimerId);

  if (calmMode) {
    if (badge) { badge.className = 'gv-badge pass'; badge.textContent = `${passed}/${results.length} 通过 ✓`; }
    return;
  }
  let n = 0;
  if (badge) { badge.className = 'gv-badge'; badge.textContent = `断言中 0/${results.length}`; }
  gvTimerId = setInterval(() => {
    n += 3;
    if (n >= results.length) {
      clearInterval(gvTimerId);
      gvTimerId = null;
      if (badge) { badge.className = 'gv-badge pass'; badge.textContent = `${passed}/${results.length} 通过 ✓`; }
    } else if (badge) {
      badge.textContent = `断言中 ${n}/${results.length}`;
    }
  }, 45);
  // 保底清理
  gvBag.set(() => {
    if (gvTimerId) { clearInterval(gvTimerId); gvTimerId = null; }
    if (badge) { badge.className = 'gv-badge pass'; badge.textContent = `${passed}/${results.length} 通过 ✓`; }
  }, 1200);
}

const runGvBtn = $('#run-gv-btn');
if (runGvBtn) runGvBtn.addEventListener('click', runGoldenVectorsSelfTest);

// 红心 & 连胜交互
let simHearts = 5;
let simStreak = 5;
let simFreezes = 1;

function renderHearts() {
  $$('#hearts-line .heart-ic').forEach((svg, i) => svg.classList.toggle('off', i >= simHearts));
  $('#hearts-count').textContent = `${simHearts} / 5`;
}

const heartLoseBtn = $('#heart-lose');
const heartReviewBtn = $('#heart-review');
if (heartLoseBtn) {
  heartLoseBtn.addEventListener('click', () => {
    simHearts = Math.max(0, simHearts - 1);
    renderHearts();
    const log = $('#streak-log');
    log.className = 'sim-log' + (simHearts === 0 ? ' warn' : '');
    log.textContent = simHearts === 0
      ? '红心耗尽（0/5）：每 300 秒（5 分钟）恢复 1 颗，或用 350 宝石补满；可先做复习。'
      : `答错扣 1 颗红心 → 剩 ${simHearts}/5；定时恢复计时已启动（5 分钟 / 颗）。`;
  });
}
if (heartReviewBtn) {
  heartReviewBtn.addEventListener('click', () => {
    const reward = reviewHeartReward(5, simHearts);
    simHearts = Math.min(MAX_HEARTS, simHearts + reward);
    renderHearts();
    const log = $('#streak-log');
    log.className = 'sim-log good';
    log.textContent = reward > 0
      ? `reviewHeartReward(5, …) = ${reward}：本轮复习答对 ≥5 题，返还 1 颗心 → ${simHearts}/5。`
      : '红心已满（5/5）：复习奖励不会超出 MAX_HEARTS 上限。';
  });
}
$$('#streak-btns [data-scase]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.scase;
    const map = {
      normal: { gapDays: 1, isMonday: false },
      monday: { gapDays: 1, isMonday: true },
      gap2: { gapDays: 2, isMonday: false },
      rewind: { gapDays: -1, isMonday: false },
    };
    const inp = map[kind];
    const prevS = simStreak;
    const prevF = simFreezes;
    const r = advanceStreak({ streak: simStreak, freezes: simFreezes, gapDays: inp.gapDays, isMonday: inp.isMonday });
    simStreak = r.streak;
    simFreezes = r.freezes;
    $('#streak-val').textContent = String(simStreak);
    $('#freeze-val').textContent = `${simFreezes} / 2`;
    const log = $('#streak-log');
    log.className = 'sim-log ' + (r.freezesConsumed > 0 ? 'good' : (simStreak === 1 && inp.gapDays >= 2 ? 'warn' : ''));
    let extra = '';
    if (r.freezesConsumed > 0) extra = ` · 护盾自动消耗 ${r.freezesConsumed} 个保住连胜！`;
    else if (inp.gapDays === 1 && inp.isMonday && prevF !== simFreezes) extra = ' · 周一自动补 1 个护盾（封顶 2）';
    else if (inp.gapDays === 1 && inp.isMonday && prevF === 2) extra = ' · 护盾已满 2 个，不再增加';
    else if (simStreak === 1 && inp.gapDays >= 2) extra = ' · 护盾不足：连胜归 1，护盾保留不扣';
    else if (inp.gapDays <= 0) extra = ' · 同日重复或时钟回拨，一切不变';
    log.textContent = `advanceStreak → streak ${prevS}→${r.streak}，freezes ${prevF}→${r.freezes}，consumed=${r.freezesConsumed}${extra}`;
  });
});

/* ==========================================================================
   功能 2B：代码打字机（支持 TS 与 JSON）+ 行内展开标注（带文档深链）
   ========================================================================== */
const KEYWORDS_TS = new Set([
  'export', 'function', 'const', 'let', 'var', 'return', 'if', 'else', 'for', 'of', 'in', 'import',
  'from', 'as', 'type', 'interface', 'true', 'false', 'null', 'async', 'await', 'new', 'throw', 'typeof',
]);
const TYPE_WORDS_TS = new Set(['string', 'boolean', 'number', 'void', 'unknown', 'LessonXpInput', 'LessonGemDripInput']);

function tokenizeCodeLine(line, jsonMode) {
  const tokens = [];
  let i = 0;
  const push = (t, c) => {
    if (!t) return;
    const last = tokens[tokens.length - 1];
    if (last && last.c === c && last.mark === undefined) last.t += t;
    else tokens.push({ t, c });
  };

  while (i < line.length) {
    const ch = line[i];
    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /\s/.test(line[j])) j++;
      push(line.slice(i, j), '');
      i = j;
      continue;
    }
    if (!jsonMode && ch === '/' && line[i + 1] === '/') {
      push(line.slice(i), 'tok-c');
      break;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') { j += 2; continue; }
        if (line[j] === ch) { j++; break; }
        j++;
      }
      const str = line.slice(i, j);
      let k = j;
      while (k < line.length && line[k] === ' ') k++;
      const isKey = line[k] === ':';
      push(str, isKey ? 'tok-jk' : (jsonMode && isKey ? 'tok-jk' : 'tok-s'));
      i = j;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_$]/.test(line[j])) j++;
      while (j < line.length && line[j] === '.' && /[A-Za-z_$]/.test(line[j + 1] || '')) {
        j++;
        while (j < line.length && /[A-Za-z0-9_$]/.test(line[j])) j++;
      }
      const word = line.slice(i, j);
      let cls = 'tok-p';
      if (jsonMode && (word === 'true' || word === 'false' || word === 'null')) cls = 'tok-b';
      else if (word.indexOf('.') === -1) {
        if (KEYWORDS_TS.has(word)) cls = 'tok-k';
        else if (TYPE_WORDS_TS.has(word)) cls = 'tok-t';
        else if (/^[A-Z]/.test(word) && word.length > 3 && !word.includes('_')) cls = 'tok-t';
      } else {
        cls = word.includes('XP') || word.includes('GEM') ? 'tok-n' : 'tok-p';
      }
      push(word, cls);
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[0-9.]/.test(line[j])) j++;
      push(line.slice(i, j), 'tok-n');
      i = j;
      continue;
    }
    push(ch, 'tok-p');
    i++;
  }
  return tokens;
}

function markTokens(tokens, markText, noteIndex) {
  if (!markText) return tokens;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.mark !== undefined) continue;
    const idx = t.t.indexOf(markText);
    if (idx === -1) continue;
    const before = t.t.slice(0, idx);
    const mid = t.t.slice(idx, idx + markText.length);
    const after = t.t.slice(idx + markText.length);
    const repl = [];
    if (before) repl.push({ t: before, c: t.c });
    repl.push({ t: mid, c: t.c, mark: noteIndex });
    if (after) repl.push({ t: after, c: t.c });
    tokens.splice(i, 1, ...repl);
    return tokens;
  }
  return tokens;
}

const codePane = $('#code-pane');
const codeLinesRoot = $('#code-lines');
const codeShell = $('#code-shell');
const typeStatus = $('#type-status');
const typeProgress = $('#type-progress-fill');
const codeBag = new TimerBag();
let currentFileKey = 'xp';
let codeSpeed = 1;
let codeFinished = false;
let codeStarted = false;
let lineStates = [];
let noteRecords = [];
let totalBudget = 0;
let typedChars = 0;
let lastTickTs = 0;
let caretLineIdx = -1;
let stickBottom = true;
const caretEl = el('span', 'type-caret');

function updateCodeStats() {
  const doneLines = lineStates.filter((l) => l.done).length;
  const shownNotes = noteRecords.filter((n) => n.shown).length;
  $('#stat-lines').textContent = String(doneLines);
  $('#stat-notes').textContent = String(shownNotes);
}

function revealCodeNote(idx) {
  const nr = noteRecords[idx];
  if (!nr || nr.shown) return;
  nr.shown = true;
  nr.el.classList.add('on');
  if (nr.flagBtn && !nr.flagBtn.isConnected) {
    nr.codeEl.appendChild(nr.flagBtn);
    requestAnimationFrame(() => nr.flagBtn.classList.add('show'));
  }
  nr.clEl.classList.add('flash');
  codeBag.set(() => nr.clEl.classList.remove('flash'), 1000);
  updateCodeStats();
}

function buildCodeDOM(fileKey) {
  const file = CODE_FILES[fileKey];
  codeLinesRoot.replaceChildren();
  $('#note-jump-list').replaceChildren();
  lineStates = [];
  noteRecords = [];
  totalBudget = 0;

  $('#pr-label').textContent = file.pr;
  $('#sr-code').textContent =
    file.lines.map((l) => l.text).join('\n') +
    '\n\n代码行内说明：\n' +
    file.lines.filter((l) => l.note).map((l, i) => `第 ${file.lines.indexOf(l) + 1} 行 [${l.note.sev}] ${l.note.title}：${l.note.body}`).join('\n');

  const jumpList = $('#note-jump-list');
  const gateTexts = $$('#gate-list .gate-item');
  file.gates.forEach((g, i) => {
    if (gateTexts[i]) gateTexts[i].lastElementChild.textContent = g;
  });
  gateTexts.forEach((g) => g.classList.remove('done'));

  let noteCursor = 0;
  file.lines.forEach((spec, i) => {
    const hasNote = Boolean(spec.note);
    const noteIdx = hasNote ? noteCursor++ : -1;
    const rawTokens = markTokens(tokenizeCodeLine(spec.text, file.jsonMode), spec.note ? spec.note.mark : null, noteIdx);

    const cl = el('div', 'cl');
    const num = el('span', 'cl-num', String(i + 1));
    const codeEl = el('span', 'cl-code');
    cl.append(num, codeEl);
    codeLinesRoot.appendChild(cl);

    let pos = 0;
    const tokenMeta = [];
    rawTokens.forEach((t) => {
      const span = el('span', t.c || '');
      if (t.mark !== undefined) {
        span.classList.add('inline-hl');
        span.dataset.note = String(t.mark);
        span.addEventListener('click', () => focusCodeNote(t.mark));
      }
      span._n = -1;
      codeEl.appendChild(span);
      tokenMeta.push({ el: span, start: pos, len: t.t.length, full: t.t });
      pos += t.t.length;
    });

    const ls = {
      index: i, codeEl, tokens: tokenMeta, textLen: spec.text.length,
      start: totalBudget, end: totalBudget + Math.max(spec.text.length, 1),
      done: false, rendered: -1, noteIndex: noteIdx,
    };
    totalBudget = ls.end;
    lineStates.push(ls);

    if (spec.note) {
      const nd = spec.note;
      const noteEl = el('div', 'inline-note');
      const top = el('div', 'note-top');
      top.appendChild(el('span', 'note-badge', `注解 ${noteIdx + 1} · ${nd.title}`));
      top.appendChild(el('span', 'note-sev', nd.sev), el('span', 'note-loc', `L${i + 1}`));
      noteEl.append(top, el('div', 'note-body', nd.body));
      if (nd.del || nd.add) {
        const diff = el('div', 'note-diff');
        if (nd.del) diff.appendChild(el('span', 'del', '- ' + nd.del));
        if (nd.add) diff.appendChild(el('span', 'add', '+ ' + nd.add));
        noteEl.appendChild(diff);
      }
      if (nd.link) {
        const lr = el('div', 'note-link-row');
        const a = el('a', 'doc-badge-tag', nd.linkLabel || '阅读对应文档 ↗');
        a.href = 'https://chinastudy.tanle.cc.cd' + nd.link;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.addEventListener('click', (e) => e.stopPropagation());
        lr.appendChild(a);
        noteEl.appendChild(lr);
      }
      noteEl.addEventListener('click', () => focusCodeNote(noteIdx));
      codeLinesRoot.appendChild(noteEl);

      const flagBtn = el('button', 'line-flag', String(noteIdx + 1));
      flagBtn.type = 'button';
      flagBtn.title = nd.title;
      flagBtn.addEventListener('click', (e) => { e.stopPropagation(); focusCodeNote(noteIdx); });

      const jumpBtn = el('button', 'note-jump');
      jumpBtn.type = 'button';
      jumpBtn.appendChild(el('span', 'nj-num', String(noteIdx + 1)));
      const txt = el('span', 'nj-txt', nd.title);
      txt.appendChild(el('small', '', `L${i + 1} · ${nd.sev}`));
      jumpBtn.appendChild(txt);
      jumpBtn.addEventListener('click', () => {
        $$('.note-jump', jumpList).forEach((n) => n.classList.remove('active'));
        jumpBtn.classList.add('active');
        focusCodeNote(noteIdx);
      });
      jumpList.appendChild(jumpBtn);

      noteRecords.push({ line: i, el: noteEl, flagBtn, clEl: cl, codeEl, shown: false });
    }
  });
  if (codePane) codePane.scrollTop = 0;
}

function renderLineTokens(ls, localChars) {
  const nTotal = Math.floor(localChars);
  if (nTotal === ls.rendered) return;
  ls.rendered = nTotal;
  ls.tokens.forEach((tm) => {
    const n = clamp(nTotal - tm.start, 0, tm.len);
    if (tm.el._n !== n) {
      tm.el.textContent = tm.full.slice(0, n);
      tm.el._n = n;
    }
  });
}

function completeLineVisuals(ls) {
  if (ls.done) return;
  ls.done = true;
  renderLineTokens(ls, ls.textLen);
  $$('.inline-hl', ls.codeEl).forEach((s) => s.classList.add('lit'));
  if (ls.noteIndex >= 0) revealCodeNote(ls.noteIndex);
}

function updateGateProgress(p) {
  const ths = [0.22, 0.48, 0.74, 0.98];
  const gates = $$('#gate-list .gate-item');
  ths.forEach((t, i) => { if (p >= t && gates[i]) gates[i].classList.add('done'); });
}

function tickCode(now) {
  if (calmMode) { finishCode(); return; }
  const dt = lastTickTs ? Math.min(64, now - lastTickTs) : 16;
  lastTickTs = now;
  typedChars = Math.min(totalBudget, typedChars + (dt / 1000) * 78 * codeSpeed);

  lineStates.forEach((ls) => {
    if (ls.done) return;
    renderLineTokens(ls, clamp(typedChars - ls.start, 0, ls.textLen));
    if (typedChars >= ls.end) completeLineVisuals(ls);
  });

  const p = totalBudget ? clamp(typedChars / totalBudget, 0, 1) : 1;
  typeProgress.style.width = (p * 100).toFixed(2) + '%';
  updateGateProgress(p);

  const activeIdx = lineStates.findIndex((ls) => !ls.done && typedChars >= ls.start);
  const targetIdx = activeIdx === -1 ? lineStates.length - 1 : activeIdx;
  if (targetIdx !== caretLineIdx && lineStates[targetIdx]) {
    caretLineIdx = targetIdx;
    lineStates[targetIdx].codeEl.appendChild(caretEl);
    if (typeStatus) typeStatus.textContent = `正在输入 · L${targetIdx + 1}/${lineStates.length}`;
  }
  if (stickBottom && codePane) codePane.scrollTop = codePane.scrollHeight;

  if (typedChars < totalBudget) codeBag.raf(tickCode);
  else finishCode();
}

function finishCode() {
  codeBag.clear();
  lineStates.forEach((ls) => completeLineVisuals(ls));
  if (caretEl.parentNode) caretEl.remove();
  typedChars = totalBudget;
  typeProgress.style.width = '100%';
  updateGateProgress(1);
  $$('#gate-list .gate-item').forEach((g) => g.classList.add('done'));
  $('#stat-tests').textContent = `${TOTAL_VECTORS}/${TOTAL_VECTORS}`;
  updateCodeStats();
  if (typeStatus) {
    typeStatus.classList.add('done');
    typeStatus.textContent = `加载完成 · ${noteRecords.length} 条行内注解`;
  }
  codeFinished = true;
  stickBottom = false;
  if (codePane) codePane.scrollTo({ top: 0, behavior: (reduceMotion || calmMode) ? 'auto' : 'smooth' });
}

function startCode(fileKey = currentFileKey) {
  currentFileKey = fileKey;
  codeStarted = true;
  codeFinished = false;
  codeBag.clear();
  typedChars = 0;
  lastTickTs = 0;
  caretLineIdx = -1;
  stickBottom = true;

  $$('#file-tabs .file-tab').forEach((btn) => {
    const on = btn.dataset.file === fileKey;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });

  buildCodeDOM(fileKey);
  typeProgress.style.width = '0%';
  $('#stat-tests').textContent = `${gvPassCount}/${TOTAL_VECTORS}`;
  if (typeStatus) {
    typeStatus.classList.remove('done');
    typeStatus.textContent = calmMode ? '完整源码已展示' : '正在读取源码…';
  }
  if (calmMode) { finishCode(); return; }
  codeBag.raf(tickCode);
}

function focusCodeNote(idx) {
  const nr = noteRecords[idx];
  if (!nr || !codePane) return;
  if (!nr.shown) revealCodeNote(idx);
  stickBottom = false;
  const paneRect = codePane.getBoundingClientRect();
  const noteRect = nr.el.getBoundingClientRect();
  codePane.scrollTo({ top: Math.max(0, codePane.scrollTop + (noteRect.top - paneRect.top) - 22), behavior: (reduceMotion || calmMode) ? 'auto' : 'smooth' });
  nr.el.classList.add('pulse');
  nr.clEl.classList.add('flash');
  clearTimeout(nr._pulseTimer);
  nr._pulseTimer = setTimeout(() => { nr.el.classList.remove('pulse'); nr.el.classList.remove('flash'); }, 1500);
}

if (codeShell) {
  buildCodeDOM('xp');
  $$('#file-tabs .file-tab').forEach((btn) => btn.addEventListener('click', () => startCode(btn.dataset.file)));
  const replayBtn = $('#code-replay');
  if (replayBtn) replayBtn.addEventListener('click', () => startCode(currentFileKey));
  const speedBtn = $('#speed-btn');
  if (speedBtn) speedBtn.addEventListener('click', () => {
    codeSpeed = codeSpeed === 1 ? 2 : 1;
    speedBtn.textContent = codeSpeed + '× 速度';
  });
  if (codePane) {
    codePane.addEventListener('wheel', () => {
      stickBottom = codePane.scrollTop + codePane.clientHeight >= codePane.scrollHeight - 56;
    }, { passive: true });
  }

  // 进入游戏化区域时自动跑一次黄金向量自检，代码区进入视口再开始打字
  const gamiSec = $('#gamification');
  const gvIO = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { runGoldenVectorsSelfTest(); obs.unobserve(e.target); } });
  }, { threshold: 0.18 });
  if (gamiSec) gvIO.observe($('.gami-grid'));

  const codeIO = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { startCode(currentFileKey); obs.unobserve(e.target); } });
  }, { threshold: 0.2 });
  codeIO.observe(codeShell);
}

/* ==========================================================================
   功能 3：离线语音包（在线测速 / 本地 zip、16 条分批、断网试听、清缓存边界）
   ========================================================================== */
const ofBag = new TimerBag();
let ofMode = 'online';
let ofPlat = 'web';
let ofInstalled = false;
let ofOffline = false;
let ofPlayTimer = null;
let ofHasPlayed = false;
let ofBatchCount = 0;
const OF_ORIG_SIZES = ['5.1 MB', '随用随取', '本地生成', '可再生'];

function resetOfCacheVisuals() {
  $$('#of-cache-chips .cache-chip').forEach((chip, i) => {
    chip.classList.remove('cleared');
    const s = chip.querySelector('[data-chsize]');
    if (s) s.textContent = OF_ORIG_SIZES[i] || '';
  });
  const note = $('#of-clean-note');
  if (note) note.textContent = '清理缓存会同时移除离线语音，下次打开 App 状态自愈为「未安装」。';
}

function renderOfNetState() {
  const netBtn = $('#net-toggle');
  if (netBtn) {
    netBtn.classList.toggle('off', ofOffline);
    netBtn.setAttribute('aria-pressed', String(ofOffline));
    netBtn.textContent = ofOffline ? '已断网 · 点击恢复在线' : '在线 · 点击模拟断网';
  }
  const title = $('#of-tts-title');
  const sub = $('#of-tts-sub');
  if (!title || !sub) return;
  if (ofOffline) {
    if (ofInstalled) {
      title.textContent = '当前状态：已断网 · 本地音频可正常朗读';
      sub.textContent = ofPlat === 'web' ? '命中 Service Worker 缓存 /audio/ · 零网络请求' : '命中私有目录 offline-audio/ · 零网络请求';
    } else {
      title.textContent = '当前状态：已断网 · 语音包尚未安装';
      sub.textContent = '教材、题目、教学卡仍可正常离线学习；安装语音包后朗读也能离线';
    }
  } else if (ofInstalled) {
    title.textContent = '语音包状态：已安装（491 / 491）';
    sub.textContent = '预生成音频优先 · 离线在线都能用项目自己的音色';
  } else {
    title.textContent = '语音包状态：未安装';
    sub.textContent = '点击「试听波形」或切换网络状态体验音源逻辑';
  }
}

function playOfWave() {
  const card = $('#of-tts-card');
  const btn = $('#of-play-btn');
  if (!card) return;
  card.classList.remove('playing');
  void card.offsetWidth;
  card.classList.add('playing');
  if (btn) { btn.textContent = '播放中（演示波形）…'; btn.disabled = true; }
  if (ofOffline && ofInstalled) {
    const sub = $('#of-tts-sub');
    if (sub) sub.textContent = '正在播放本机缓存音频：「½ 除以 ¼ 等于多少？」（纯视觉波形演示）';
  }
  clearTimeout(ofPlayTimer);
  ofPlayTimer = setTimeout(() => {
    card.classList.remove('playing');
    if (btn) { btn.textContent = '试听波形'; btn.disabled = false; }
    renderOfNetState();
  }, calmMode ? 250 : 2900);
}

function applyOfModeUI() {
  $$('#of-mode-tabs .seg-btn').forEach((b) => {
    const on = b.dataset.omode === ofMode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  $$('#of-plat-tabs .seg-btn').forEach((b) => {
    const on = b.dataset.oplat === ofPlat;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const rows = $$('#of-src-list .src-row');
  const pathEl = $('#of-cache-path');
  const entryEl = $('#of-entry-path');
  if (pathEl) pathEl.textContent = ofPlat === 'web'
    ? '缓存位置：Service Worker Cache Storage（/audio/ 路径）'
    : '缓存位置：应用私有目录 offline-audio/（APK 外置资源）';
  if (entryEl) entryEl.textContent = ofPlat === 'web' ? '入口：我的 → 离线语音包' : '入口：设置 → 离线语音包（或首次引导下载）';

  if (ofMode === 'online') {
    rows[0].hidden = false; rows[1].hidden = false; rows[2].hidden = false;
    rows[0].querySelector('span').textContent = 'GitHub 原站';
    rows[1].querySelector('span').textContent = '加速镜像 1';
    rows[2].querySelector('span').textContent = '加速镜像 2';
  } else {
    rows[0].hidden = false; rows[1].hidden = true; rows[2].hidden = true;
    rows[0].querySelector('span').textContent = '本地 zip 文件';
  }
}

function playOfInstall() {
  ofBag.clear();
  ofHasPlayed = true;
  ofInstalled = false;
  ofBatchCount = 0;
  resetOfCacheVisuals();
  applyOfModeUI();

  const rows = $$('#of-src-list .src-row');
  rows.forEach((r) => {
    r.classList.remove('pick');
    r.querySelector('i').style.width = '0%';
    r.querySelector('.src-ms').textContent = '待测速';
  });
  $('#of-count').textContent = '0';
  $('#of-pct').textContent = '0%';
  $('#of-bar').style.width = '0%';
  $('#of-batch-meta').textContent = '准备写入缓存 · 每 16 条一批，批次之间让出主线程';
  renderOfNetState();

  const startBatches = (delay) => {
    // 31 批：30 批 × 16 条 + 最后 1 批 11 条 = 491 条
    for (let b = 1; b <= 31; b++) {
      ofBag.set(() => {
        const count = Math.min(491, b * 16);
        ofBatchCount = count;
        $('#of-count').textContent = formatNum(count);
        const pct = Math.round((count / 491) * 100);
        $('#of-pct').textContent = pct + '%';
        $('#of-bar').style.width = (count / 491 * 100).toFixed(2) + '%';
        const sizeNow = b === 31 ? 11 : 16;
        $('#of-batch-meta').textContent = `第 ${b} / 31 批 · 写入 ${sizeNow} 条后让出主线程`;
        $('#of-fps').textContent = b % 2 === 0 ? '主线程让出 ✓ 60 fps' : '主线程流畅 · 不卡界面';
        if (b === 31) {
          ofBag.set(() => {
            ofInstalled = true;
            $('#of-batch-meta').textContent = '安装完成 ✓ 491 段全部写入本机缓存';
            const s0 = $('#of-cache-chips .cache-chip [data-chsize]');
            if (s0) s0.textContent = '已缓存 5.1 MB';
            renderOfNetState();
          }, calmMode ? 0 : 150);
        }
      }, delay + b * (calmMode ? 0 : 65));
    }
  };

  if (calmMode) {
    if (ofMode === 'online') {
      rows[0].querySelector('i').style.width = '34%'; rows[0].querySelector('.src-ms').textContent = '218 ms';
      rows[1].querySelector('i').style.width = '95%'; rows[1].querySelector('.src-ms').textContent = '86 ms · 选用';
      rows[1].classList.add('pick');
      rows[2].querySelector('i').style.width = '58%'; rows[2].querySelector('.src-ms').textContent = '164 ms';
    } else {
      rows[0].querySelector('i').style.width = '100%'; rows[0].querySelector('.src-ms').textContent = '5.1 MB · 本地'; rows[0].classList.add('pick');
    }
    startBatches(0);
    return;
  }

  if (ofMode === 'online') {
    $('#of-src-title').textContent = 'GitHub 最新 Release 资产 · 原站与镜像并发测速（延迟为演示值）';
    ofBag.set(() => {
      rows[0].querySelector('i').style.width = '34%';
      rows[1].querySelector('i').style.width = '95%';
      rows[2].querySelector('i').style.width = '58%';
    }, 180);
    ofBag.set(() => {
      rows[0].querySelector('.src-ms').textContent = '218 ms';
      rows[1].querySelector('.src-ms').textContent = '86 ms';
      rows[2].querySelector('.src-ms').textContent = '164 ms';
    }, 850);
    ofBag.set(() => {
      rows[1].classList.add('pick');
      rows[1].querySelector('.src-ms').textContent = '86 ms · 选用';
      $('#of-batch-meta').textContent = '测速完成：选择镜像 1 开始下载并解压 zip…';
    }, 1050);
    startBatches(1250);
  } else {
    $('#of-src-title').textContent = '手动选择本地 ChinaStudyFree-Offline-TTS.zip · 无需网络与 CORS';
    ofBag.set(() => {
      rows[0].querySelector('i').style.width = '100%';
      rows[0].querySelector('.src-ms').textContent = '5.1 MB 就绪';
      rows[0].classList.add('pick');
    }, 150);
    startBatches(450);
  }
}

$$('#of-mode-tabs .seg-btn').forEach((b) => b.addEventListener('click', () => {
  ofMode = b.dataset.omode;
  playOfInstall();
}));
$$('#of-plat-tabs .seg-btn').forEach((b) => b.addEventListener('click', () => {
  ofPlat = b.dataset.oplat;
  applyOfModeUI();
  renderOfNetState();
}));
const ofReplayBtn = $('#of-replay');
if (ofReplayBtn) ofReplayBtn.addEventListener('click', playOfInstall);
const ofPlayBtn = $('#of-play-btn');
if (ofPlayBtn) ofPlayBtn.addEventListener('click', playOfWave);

const netToggle = $('#net-toggle');
if (netToggle) {
  netToggle.addEventListener('click', () => {
    ofOffline = !ofOffline;
    renderOfNetState();
    if (ofOffline && ofInstalled) playOfWave();
  });
}

const ofCleanBtn = $('#of-clean-btn');
if (ofCleanBtn) {
  ofCleanBtn.addEventListener('click', () => {
    ofBag.clear();
    ofInstalled = false;
    ofBatchCount = 0;
    clearTimeout(ofPlayTimer);
    $('#of-tts-card').classList.remove('playing');
    const playB = $('#of-play-btn');
    if (playB) { playB.disabled = false; playB.textContent = '试听波形'; }

    const chips = $$('#of-cache-chips .cache-chip');
    chips.forEach((chip, i) => {
      setTimeout(() => {
        chip.classList.add('cleared');
        const s = chip.querySelector('[data-chsize]');
        if (s) s.textContent = i === 0 ? '0 MB' : '已清理';
      }, calmMode ? 0 : i * 90);
    });
    $('#of-count').textContent = '0';
    $('#of-pct').textContent = '0%';
    $('#of-bar').style.width = '0%';
    $('#of-batch-meta').textContent = '缓存已清空 · 离线语音状态自愈为「未安装」，可重新下载';
    $('#of-clean-note').textContent = '已清理缓存（含离线语音）：学习进度、宝石、连胜和错题本分毫未动 ✓';
    renderOfNetState();
  });
}

applyOfModeUI();
renderOfNetState();
const ofIO = new IntersectionObserver((entries, obs) => {
  entries.forEach((e) => { if (e.isIntersecting) { playOfInstall(); obs.unobserve(e.target); } });
}, { threshold: 0.22 });
if ($('#of-shell')) ofIO.observe($('#of-shell'));

/* ==========================================================================
   功能 4：班级报告（真实 4 指标计数 + 每日 XP 汇总 SVG 绘制）+ 云端同步交互
   ========================================================================== */
const CLASS_DAILY = [
  { label: '12/12', full: '12月12日 · 周六', xp: 4820, base: 4900 },
  { label: '12/13', full: '12月13日 · 周日', xp: 5180, base: 4920 },
  { label: '12/14', full: '12月14日 · 周一', xp: 7420, base: 5000 },
  { label: '12/15', full: '12月15日 · 周二', xp: 7860, base: 5050 },
  { label: '12/16', full: '12月16日 · 周三', xp: 7610, base: 5100 },
  { label: '12/17', full: '12月17日 · 周四', xp: 8240, base: 5150 },
  { label: '12/18', full: '12月18日 · 周五', xp: 8580, base: 5200 },
  { label: '12/19', full: '12月19日 · 周六', xp: 5890, base: 5200 },
  { label: '12/20', full: '12月20日 · 周日', xp: 6240, base: 5240 },
  { label: '12/21', full: '12月21日 · 周一', xp: 9120, base: 5300 },
  { label: '12/22', full: '12月22日 · 周二', xp: 9460, base: 5360 },
  { label: '12/23', full: '12月23日 · 周三', xp: 9280, base: 5400 },
  { label: '12/24', full: '12月24日 · 周四', xp: 9760, base: 5460 },
  { label: '12/25', full: '12月25日 · 周五', xp: 9960, base: 5500 },
];
const CH = { L: 48, R: 718, T: 22, B: 212, W: 670, H: 190, YMAX: 11000 };
const dashBag = new TimerBag();
const privacyRing = $('#privacy-ring');
let rangeDays = 14;
let ckChartP = 0;
let classPlayed = false;
let classView = 'class';
let dashMobileLast = window.innerWidth < 640;
let gridDone = false;
let chartModel = { pts: [], bars: [], circles: [], slice: [], mainLen: 1 };

function smoothPath(pts) {
  if (!pts.length) return '';
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = clamp(p1.y + (p2.y - p0.y) / 6, CH.T - 4, CH.B);
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = clamp(p2.y - (p3.y - p1.y) / 6, CH.T - 4, CH.B);
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function buildChartGrid() {
  if (gridDone) return;
  const g = $('#chart-grid');
  for (let v = 0; v <= 10000; v += 2500) {
    const y = CH.B - (v / CH.YMAX) * CH.H;
    g.appendChild(svgEl('line', { x1: CH.L, y1: y, x2: CH.R, y2: y, stroke: v === 0 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)' }));
    const t = svgEl('text', { x: CH.L - 10, y: y + 4, 'text-anchor': 'end', class: 'axis-text' });
    t.textContent = v === 0 ? '0' : (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k';
    g.appendChild(t);
  }
  gridDone = true;
}

function hideChartTip() {
  const tip = $('#chart-tip');
  if (tip) { tip.classList.remove('show'); tip.setAttribute('aria-hidden', 'true'); }
  const g = $('#chart-guide');
  const d = $('#chart-hover-dot');
  if (g) g.setAttribute('visibility', 'hidden');
  if (d) d.setAttribute('visibility', 'hidden');
}

function prepareChart(days) {
  buildChartGrid();
  const slice = CLASS_DAILY.slice(-days);
  const pts = slice.map((d, i) => ({
    x: CH.L + (slice.length === 1 ? 0 : (i / (slice.length - 1)) * CH.W),
    y: CH.B - (d.xp / CH.YMAX) * CH.H,
  }));
  const basePts = slice.map((d, i) => ({ x: pts[i].x, y: CH.B - (d.base / CH.YMAX) * CH.H }));

  const mainD = smoothPath(pts);
  mainLineEl().setAttribute('d', mainD);
  mainLineEl().setAttribute('pathLength', '1');
  $('#chart-area').setAttribute('d', mainD + ` L ${pts[pts.length - 1].x.toFixed(2)} ${CH.B} L ${pts[0].x.toFixed(2)} ${CH.B} Z`);
  $('#chart-base-line').setAttribute('d', smoothPath(basePts));

  const barsG = $('#chart-bars');
  const pointsG = $('#chart-points');
  const xl = $('#chart-x-labels');
  barsG.replaceChildren(); pointsG.replaceChildren(); xl.replaceChildren();

  const bars = [];
  const circles = [];
  const barW = Math.min(24, (CH.W / slice.length) * 0.34);
  const mobile = window.innerWidth < 640;
  dashMobileLast = mobile;
  const step = days === 7 ? (mobile ? 2 : 1) : (mobile ? 4 : 2);

  slice.forEach((d, i) => {
    const rect = svgEl('rect', { x: (pts[i].x - barW / 2).toFixed(2), y: CH.B, width: barW.toFixed(2), height: '0', rx: '3', fill: 'rgba(105,192,255,.12)' });
    rect.dataset.h = String((d.xp / CH.YMAX) * CH.H * 0.28);
    barsG.appendChild(rect);
    bars.push(rect);
    const c = svgEl('circle', { cx: pts[i].x.toFixed(2), cy: pts[i].y.toFixed(2), r: '3.2', fill: '#0f1011', stroke: '#69c0ff', 'stroke-width': '2', opacity: '0' });
    pointsG.appendChild(c);
    circles.push(c);
    if (i % step === 0) {
      const t = svgEl('text', { x: pts[i].x.toFixed(2), y: '238', 'text-anchor': 'middle', class: 'axis-text' });
      t.textContent = d.label;
      xl.appendChild(t);
    }
  });

  mainLineEl().style.strokeDasharray = '1';
  mainLineEl().style.strokeDashoffset = '1';
  chartModel = { pts, bars, circles, slice, mainLen: mainLineEl().getTotalLength() || 1 };
  hideChartTip();
}

function mainLineEl() { return $('#chart-main-line'); }

function renderChartProgress(p) {
  ckChartP = p;
  const { pts, bars, circles, mainLen } = chartModel;
  if (!pts.length) return;
  mainLineEl().style.strokeDashoffset = String(1 - p);
  const tip = mainLineEl().getPointAtLength(mainLen * p);
  $('#chart-clip-rect').setAttribute('width', Math.max(0, tip.x - CH.L + 2).toFixed(2));
  const hg = $('#chart-head');
  hg.setAttribute('transform', `translate(${tip.x.toFixed(2)}, ${tip.y.toFixed(2)})`);
  hg.setAttribute('opacity', p > 0.002 && p < 0.997 ? '1' : '0');

  pts.forEach((pt, i) => {
    const bp = clamp((p - (i / pts.length) * 0.24) / 0.66, 0, 1);
    const h = Number(bars[i].dataset.h) * easeOutCubic(bp);
    bars[i].setAttribute('y', (CH.B - h).toFixed(2));
    bars[i].setAttribute('height', Math.max(0, h).toFixed(2));
    circles[i].setAttribute('opacity', p >= 0.999 || tip.x >= pt.x - 2 ? '1' : '0');
  });
}

function animateChartDraw() {
  dashBag.clear();
  prepareChart(rangeDays);
  const sumXp = CLASS_DAILY.slice(-rangeDays).reduce((s, d) => s + d.xp, 0);
  $('#chart-summary').textContent = `近 ${rangeDays} 天全班累计 XP：${formatNum(sumXp)} · 悬停或按 ← → 查看每日明细`;

  if (privacyRing) {
    if (calmMode) { privacyRing.style.transition = 'none'; privacyRing.style.strokeDashoffset = '0'; }
    else {
      privacyRing.style.transition = 'none'; privacyRing.style.strokeDashoffset = '100';
      void privacyRing.getBoundingClientRect();
      privacyRing.style.transition = ''; privacyRing.style.strokeDashoffset = '0';
    }
  }

  if (calmMode) { renderChartProgress(1); return; }
  renderChartProgress(0);
  const start = performance.now();
  const step = (now) => {
    const p = clamp((now - start) / 1900, 0, 1);
    renderChartProgress(p);
    if (p < 1) dashBag.raf(step);
    else renderChartProgress(1);
  };
  dashBag.raf(step);
}

function refreshClassKpis(fromZero) {
  const items = [
    ['#ck-synced', 36, 0], ['#ck-avgxp', 1864, 0], ['#ck-lessons', 986, 0], ['#ck-stars', 2914, 0],
  ];
  items.forEach(([sel, target, dec]) => {
    const node = $(sel);
    if (!node) return;
    if (fromZero) node._curVal = 0;
    animateNumber(node, target, { decimals: dec, duration: fromZero ? 1600 : 900, from: fromZero ? 0 : undefined, bag: dashBag });
  });
  $('#ck-synced-pct').firstChild.nodeValue = (36 / 42 * 100).toFixed(1) + '%';
}

function playClassDashboard(fromZero = true) {
  classPlayed = true;
  const shell = $('#cloud-shell');
  if (shell) {
    shell.classList.remove('dash-animated');
    void shell.offsetWidth;
    shell.classList.add('dash-animated');
  }
  refreshClassKpis(fromZero);
  animateChartDraw();
}

$$('#range-tabs .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    rangeDays = Number(btn.dataset.days);
    $$('#range-tabs .seg-btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    // KPI 为班级累计值保持不变，图表按时间窗口重绘
    dashBag.clear();
    refreshClassKpis(false);
    prepareChart(rangeDays);
    renderChartProgress(0);
    if (calmMode) { renderChartProgress(1); return; }
    const start = performance.now();
    const step = (now) => {
      const p = clamp((now - start) / 1500, 0, 1);
      renderChartProgress(p);
      if (p < 1) dashBag.raf(step);
    };
    dashBag.raf(step);
    $('#chart-summary').textContent = `近 ${rangeDays} 天趋势已重绘 · 悬停查看每日 XP`;
  });
});

const chartReplayBtn = $('#chart-replay');
if (chartReplayBtn) chartReplayBtn.addEventListener('click', () => animateChartDraw());
const dashReplayBtn = $('#dash-replay');
if (dashReplayBtn) dashReplayBtn.addEventListener('click', () => playClassDashboard(true));

function showChartTip(i) {
  if (!chartModel.pts[i]) return;
  const d = chartModel.slice[i];
  const pt = chartModel.pts[i];
  const tip = $('#chart-tip');
  const wrap = $('#chart-wrap');
  const svg = $('#chart-svg');
  $('#chart-guide').setAttribute('x1', pt.x.toFixed(2));
  $('#chart-guide').setAttribute('x2', pt.x.toFixed(2));
  $('#chart-guide').setAttribute('visibility', 'visible');
  $('#chart-hover-dot').setAttribute('cx', pt.x.toFixed(2));
  $('#chart-hover-dot').setAttribute('cy', pt.y.toFixed(2));
  $('#chart-hover-dot').setAttribute('visibility', 'visible');
  tip.replaceChildren(el('b', '', formatNum(d.xp) + ' XP'), el('div', '', `占人均参考线 ${(d.xp / d.base * 100).toFixed(0)}%`), el('small', '', d.full));
  const sr = svg.getBoundingClientRect();
  const px = (pt.x / 740) * sr.width + (sr.left - wrap.getBoundingClientRect().left);
  const py = (pt.y / 270) * sr.height + (sr.top - wrap.getBoundingClientRect().top);
  tip.style.left = clamp(px, 76, Math.max(76, wrap.clientWidth - 76)).toFixed(1) + 'px';
  tip.style.top = Math.max(54, py - 10).toFixed(1) + 'px';
  tip.classList.add('show');
  tip.setAttribute('aria-hidden', 'false');
}

const chartWrapEl = $('#chart-wrap');
if (chartWrapEl) {
  chartWrapEl.addEventListener('pointermove', (e) => {
    if (!chartModel.pts.length) return;
    const r = $('#chart-svg').getBoundingClientRect();
    const xSvg = (e.clientX - r.left) * (740 / r.width);
    let best = 0, bestD = Infinity;
    chartModel.pts.forEach((pt, i) => {
      const d = Math.abs(pt.x - xSvg);
      if (d < bestD) { bestD = d; best = i; }
    });
    showChartTip(best);
  });
  chartWrapEl.addEventListener('pointerleave', hideChartTip);
  let keyIdx = 0;
  chartWrapEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      keyIdx = clamp(keyIdx + (e.key === 'ArrowRight' ? 1 : -1), 0, chartModel.pts.length - 1);
      showChartTip(keyIdx);
    } else if (e.key === 'Escape') hideChartTip();
  });
  chartWrapEl.addEventListener('blur', hideChartTip);
}

// 视图切换：班级报告 ↔ 云端同步
function setCloudView(view) {
  classView = view;
  const cEl = $('#cview-class');
  const sEl = $('#cview-sync');
  if (cEl) cEl.hidden = view !== 'class';
  if (sEl) sEl.hidden = view !== 'sync';
  $$('#cloud-view-tabs .seg-btn').forEach((b) => {
    const on = b.dataset.cv === view;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  if (view === 'class' && classPlayed) animateChartDraw();
}
$$('#cloud-view-tabs .seg-btn').forEach((btn) => btn.addEventListener('click', () => setCloudView(btn.dataset.cv)));

// 初始化仪表盘静态初值：JS 下先归零等待进入视口动画
prepareChart(rangeDays);
renderChartProgress(0);
const cloudIO = new IntersectionObserver((entries, obs) => {
  entries.forEach((e) => { if (e.isIntersecting) { playClassDashboard(true); obs.unobserve(e.target); } });
}, { threshold: 0.18 });
if ($('#cloud-shell')) cloudIO.observe($('#cloud-shell'));

// ---- 云端同步交互：GitHub 登录 / 同步码绑定 / 2s 防抖 / 409 乐观锁 ----
let ghLoggedIn = false;
let autoSyncOn = true;
let localXp = 1280;
let debounceRaf = 0;
let failTimer = 0;
let cloudTs = 105;
let tsA = 105;
let tsB = 100;

const ghBtn = $('#gh-login-btn');
if (ghBtn) {
  ghBtn.addEventListener('click', () => {
    ghLoggedIn = !ghLoggedIn;
    ghBtn.textContent = ghLoggedIn ? '退出 GitHub 登录' : '用 GitHub 授权登录';
    const st = $('#gh-login-state');
    st.className = 'sync-status' + (ghLoggedIn ? ' ok' : '');
    st.textContent = ghLoggedIn
      ? 'GitHub · tanle-mtr · 已登录（只读公开 id/login/avatar，0 scope，不存 access_token）'
      : '已退出登录：本地会话 cookie 已清除，本机存档与进度完整保留。';
  });
}

const bindBtn = $('#bind-code-btn');
if (bindBtn) {
  bindBtn.addEventListener('click', async () => {
    const code = ($('#sync-code-input').value || '').trim();
    const st = $('#bind-code-status');
    if (code.length < 6 || code.length > 64) {
      st.className = 'sync-status err';
      st.textContent = `同步码长度需为 6–64 位（当前 ${code.length} 位），请修改后再试。`;
      return;
    }
    let hexPreview = '';
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
        hexPreview = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
      }
    } catch (_) {}
    const hashTxt = hexPreview ? `真实 SHA-256 摘要前缀 ${hexPreview}…` : 'SHA-256 哈希身份';
    if (!ghLoggedIn) {
      st.className = 'sync-status';
      st.textContent = `已算出同步码的 ${hashTxt}。要迁移到 GitHub 身份，请先点上方「用 GitHub 授权登录」再绑定。`;
      return;
    }
    st.className = 'sync-status ok';
    st.textContent = `绑定成功：已将同步码对应的匿名存档（${hashTxt}）迁移到 GitHub 身份，服务端不保存同步码明文，原档不删除。`;
  });
}

const autoSyncBtn = $('#autosync-btn');
if (autoSyncBtn) {
  autoSyncBtn.addEventListener('click', () => {
    autoSyncOn = !autoSyncOn;
    autoSyncBtn.classList.toggle('on', autoSyncOn);
    autoSyncBtn.setAttribute('aria-pressed', String(autoSyncOn));
    $('#sync-status').className = 'sync-status';
    $('#sync-status').textContent = autoSyncOn ? '已开启自动同步：下次进度变动将在 2 秒防抖后上传' : '已关闭自动同步：变动只保存在本机，不会自动联网';
  });
}

function completeMockUpload() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const st = $('#sync-status');
  st.className = 'sync-status ok';
  st.textContent = `上传成功 ✓ 已于 ${hh}:${mm}:${ss} 保存到云端 D1（本机 XP = ${formatNum(localXp)}，信封 validateBackup 通过）`;
  $('#debounce-bar').style.width = '0%';
}

const simXpBtn = $('#sim-xp-btn');
if (simXpBtn) {
  simXpBtn.addEventListener('click', () => {
    cancelAnimationFrame(debounceRaf);
    clearTimeout(failTimer);
    localXp += 10;
    $('#local-xp-val').textContent = formatNum(localXp);
    if (!autoSyncOn) {
      $('#sync-status').className = 'sync-status';
      $('#sync-status').textContent = `本机 XP 已变为 ${formatNum(localXp)}（自动同步已关闭，进度只存本机）`;
      return;
    }
    const st = $('#sync-status');
    st.className = 'sync-status';
    if (calmMode) { completeMockUpload(); return; }
    st.textContent = '本机 XP 已变动 · 开始 2.0 秒防抖计时（期间继续刷题不会重复上传）…';
    const bar = $('#debounce-bar');
    const start = performance.now();
    const step = (now) => {
      const p = clamp((now - start) / 2000, 0, 1);
      bar.style.width = (p * 100).toFixed(1) + '%';
      if (p < 1) debounceRaf = requestAnimationFrame(step);
      else completeMockUpload();
    };
    debounceRaf = requestAnimationFrame(step);
  });
}

const simFailBtn = $('#sim-fail-btn');
if (simFailBtn) {
  simFailBtn.addEventListener('click', () => {
    cancelAnimationFrame(debounceRaf);
    $('#debounce-bar').style.width = '0%';
    clearTimeout(failTimer);
    const st = $('#sync-status');
    st.className = 'sync-status';
    st.textContent = '正在尝试上传云端存档…';
    failTimer = setTimeout(() => {
      st.className = 'sync-status err';
      st.textContent = `同步失败（模拟网络不可达）：本机 XP ${formatNum(localXp)} 与全部进度已安全保留在本机，绝不阻塞学习！`;
    }, calmMode ? 0 : 650);
  });
}

function renderLockNodes() {
  $('#ts-a').textContent = String(tsA);
  $('#ts-cloud').textContent = String(cloudTs);
  $('#ts-b').textContent = String(tsB);
  $('#up-a-btn').textContent = `A 上传（expected=${tsA}）`;
  $('#up-b-btn').textContent = `B 上传旧档（expected=${tsB}）`;
}

const upABtn = $('#up-a-btn');
if (upABtn) upABtn.addEventListener('click', () => {
  const banner = $('#lock-banner');
  if (tsA === cloudTs) {
    cloudTs += 5; tsA = cloudTs;
    banner.className = 'lock-banner ok';
    banner.textContent = `200 OK · 设备 A 上传成功：云端 updatedAt 从 ${tsA - 5} 更新为 ${cloudTs}。设备 B 若还是旧值，上传将被拦截。`;
  } else {
    banner.className = 'lock-banner conflict';
    banner.textContent = `409 Conflict · 设备 A 携带 ${tsA}，但云端已是 ${cloudTs}，请先下载再上传。`;
  }
  renderLockNodes();
});

const upBBtn = $('#up-b-btn');
if (upBBtn) upBBtn.addEventListener('click', () => {
  const banner = $('#lock-banner');
  if (tsB === cloudTs) {
    const prev = cloudTs;
    cloudTs += 5; tsB = cloudTs;
    banner.className = 'lock-banner ok';
    banner.textContent = `200 OK · 设备 B 上传成功（时间戳已对齐），云端 updatedAt：${prev} → ${cloudTs}。`;
  } else {
    banner.className = 'lock-banner conflict';
    banner.textContent = `409 Conflict · B 带着旧时间戳 expectedUpdatedAt=${tsB} 上传，而云端已是 ${cloudTs}：拒绝覆盖！提示「请先下载再上传」，A 的新进度被完整保护。`;
  }
  renderLockNodes();
});

const dlBBtn = $('#dl-b-btn');
if (dlBBtn) dlBBtn.addEventListener('click', () => {
  tsB = cloudTs;
  const banner = $('#lock-banner');
  banner.className = 'lock-banner ok';
  banner.textContent = `已下载云端最新存档并通过 validateBackup 校验 → 设备 B 的 updatedAt 已对齐为 ${cloudTs}，现在再点「B 上传」就能成功了。`;
  renderLockNodes();
});

/* ==========================================================================
   窗口尺寸变化、统一完成函数与只读测试探针
   ========================================================================== */
let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    if (window.innerWidth > 1100) closeMenu();
    if ((window.innerWidth < 640) !== dashMobileLast) {
      prepareChart(rangeDays);
      renderChartProgress(ckChartP);
    }
    scheduleScrollFrame();
  });
}, { passive: true });

function finishHeroLesson() {
  heroBag.clear();
  heroSeen = new Set([0, 1, 2, 3]);
  heroCardIdx = 3;
  heroQuizOpen = true;
  const q = $('#hero-quiz');
  if (q) q.hidden = false;
  renderHeroCardUI();
}

function finishLoopDemo() {
  loopBag.clear();
  loopSeen = new Set([0, 1, 2, 3]);
  loopUnlocked = true;
  showLoopCard(0, true);
  unlockLoopPractice();
}

function finishOfDemo() {
  ofBag.clear();
  playOfInstall();
}

function finishClassDash() {
  dashBag.clear();
  const kpis = [['#ck-synced', 36], ['#ck-avgxp', 1864], ['#ck-lessons', 986], ['#ck-stars', 2914]];
  kpis.forEach(([sel, v]) => {
    const n = $(sel);
    if (n) { n._curVal = v; n.textContent = formatNum(v); }
  });
  const shell = $('#cloud-shell');
  if (shell) shell.classList.add('dash-animated');
  animateChartDraw();
}

function finishAllDemos() {
  finishHeroLesson();
  finishLoopDemo();
  finishCode();
  finishOfDemo();
  finishClassDash();
  runGoldenVectorsSelfTest();
}

window.__CSF_DEMO__ = {
  get state() {
    return {
      pageReady,
      activeNav: activeNavId,
      reduceMotion: reduceMQ.matches,
      calmMode,
      docCount: DOC_INDEX.length,
      modalOpen: modalBackdrop ? modalBackdrop.classList.contains('open') : false,
      heroCardIdx,
      heroQuizOpen,
      loopSeenCount: loopSeen.size,
      loopUnlocked,
      srs: { box: srsBox, correct: srsCorrect, graduated: srsGrad },
      codeFinished,
      codeNotesShown: noteRecords.filter((n) => n.shown).length,
      gvPassCount,
      totalVectors: TOTAL_VECTORS,
      ofInstalled,
      ofOffline,
      ofBatchCount,
      ckChartP,
      classView,
      ghLoggedIn,
      cloudTs,
      tsB,
    };
  },
};

scheduleScrollFrame();


  } catch (err) {
    console.error('[showcase-engine] init failed:', err)
  }

  return cleanup
}
