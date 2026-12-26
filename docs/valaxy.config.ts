import type { PressTheme } from 'valaxy-theme-press'
import { defineValaxyConfig } from 'valaxy'

/**
 * 深色模式直出插件：SSG 预渲染出的 HTML 第一帧就携带 html.dark 与深色背景变量，
 * 并把默认配色方案偏好从 auto 改为 dark，彻底消除首屏白闪。
 */
function darkSsgPlugin() {
  return {
    name: 'csf-dark-ssg',
    transformIndexHtml(html: string) {
      let out = html
      if (!/<html[^>]*\bclass=["'][^"']*\bdark\b/.test(out)) {
        if (/<html[^>]*\bclass=/.test(out)) {
          out = out.replace(/<html([^>]*?)class=["']([^"']*)["']/, '<html$1class="$2 dark"')
        }
        else {
          out = out.replace('<html', '<html class="dark"')
        }
      }
      out = out.replace("localStorage.getItem('vueuse-color-scheme') || 'auto'", "localStorage.getItem('vueuse-color-scheme') || 'dark'")
      out = out.replace('--va-c-bg: #fff;', '--va-c-bg: #08090a;')
      out = out.replace('color-scheme: light dark;', 'color-scheme: dark;')
      return out
    },
  }
}

export default defineValaxyConfig<PressTheme.Config>({
  // Vite 8 内置 devtools 插件与 @devframes/hub 在本机组合下初始化失败（DTK0014），
  // 文档站不需要它，直接关闭；不影响 Valaxy 自身的 devtools 入口。
  vite: {
    devtools: false,
    plugins: [darkSsgPlugin() as any],
  },
  siteConfig: {
    title: '聪聪学堂 文档',
    url: 'https://chinastudy.tanle.cc.cd',
    description: 'ChinaStudyFree 多端 AI 学习平台 · 四端 / 四学段 · 免费公益',
    search: { enable: true, provider: 'local' },
    lastUpdated: true,
    languages: ['zh-CN', 'en'],
  },
  theme: 'press',
  themeConfig: {
    logo: '/favicon.svg',

    nav: [
      { text: '指南', link: '/guide/' },
      { text: '功能', link: '/features/' },
      { text: '架构', link: '/architecture/' },
      { text: '构建', link: '/build/' },
      { text: '下载', link: '/download/' },
      { text: '赞助', link: '/sponsor/' },
      { text: '贡献', link: '/contributing/' },
      { text: '更新日志', link: '/guide/changelog' },
    ],

    sidebar: {
      '/guide/': { base: '/guide/', items: [{ text: '指南', items: [
        { text: '项目简介', link: '' },
        { text: '快速开始', link: 'getting-started' },
        { text: '本地开发', link: 'local-development' },
        { text: '常见问题', link: 'faq' },
        { text: '数据与隐私', link: 'privacy' },
        { text: '性能与存储', link: 'performance' },
        { text: '更新日志', link: 'changelog' },
      ] }] },
      '/features/': { base: '/features/', items: [{ text: '功能', items: [
        { text: '功能总览', link: '' },
        { text: '教学设计与学习闭环', link: 'teaching-philosophy' },
        { text: '离线语音包', link: 'offline-audio' },
        { text: '云端同步与 GitHub 登录', link: 'cloud-sync' },
        { text: '班级绑定与学习报告', link: 'class-report' },
        { text: '游戏化系统详解', link: 'gamification' },
      ] }] },
      '/architecture/': { base: '/architecture/', items: [{ text: '架构', items: [
        { text: '总览', link: '' },
        { text: '四端设计', link: 'four-platforms' },
        { text: 'Monorepo 结构', link: 'monorepo' },
        { text: 'AI 后端', link: 'ai-server' },
        { text: '云端 API', link: 'cloud-api' },
      ] }] },
      '/build/': { base: '/build/', items: [{ text: '构建与打包', items: [
        { text: 'Web 静态站', link: 'web' },
        { text: '桌面端 (Tauri)', link: 'desktop' },
        { text: '移动端 (Capacitor)', link: 'mobile' },
        { text: 'Docker 部署', link: 'docker' },
        { text: '发布流程与产物', link: 'release' },
      ] }] },
      '/download/': { base: '/download/', items: [{ text: '下载', items: [
        { text: '安装包', link: '' },
      ] }] },
      '/sponsor/': { base: '/sponsor/', items: [{ text: '赞助', items: [
        { text: '支持项目', link: '' },
      ] }] },
      '/contributing/': { base: '/contributing/', items: [{ text: '贡献', items: [
        { text: '如何参与', link: '' },
        { text: '代码规约', link: 'code-style' },
        { text: '黄金向量测试', link: 'golden-vector-tests' },
      ] }] },
    },

    editLink: {
      pattern: 'https://github.com/tanle-mtr/ChinaStudyFree/edit/main/docs/pages/:path',
      text: '编辑此页',
    },

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026 聪聪学堂 / ChinaStudyFree',
    },

    colors: {
      primary: '#1890ff',
    },

    // 保持与 OpenList 文档站一致的克制风格：不添加社交图标
    socialLinks: [],

    locales: {
      root: {
        label: '简体中文',
        lang: 'zh-CN',
        link: '/',
      },
      en: {
        label: 'English',
        lang: 'en',
        link: '/en/',
      },
    },
  },
})
