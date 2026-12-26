import { defineAppSetup } from 'valaxy'
import './transitions.css'
import '../styles/linear-docs.css'

/**
 * 文档站客户端注入：
 * 1. 过渡动画样式 + Linear × #1890ff 深色全局皮肤。
 * 2. 全站统一深色视觉，锁定 dark class，杜绝浅色主题闪烁。
 * 3. 首页 showcase 的 .js 初始显隐类支持。
 */
export default defineAppSetup(() => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.add('js', 'dark')
  try {
    localStorage.setItem('vueuse-color-scheme', 'dark')
  }
  catch {
    // 隐私模式下 localStorage 不可写时忽略，CSS 变量已强制深色
  }

  // 保险：即使通过快捷键或残留按钮触发了移除 dark 的行为，也立即恢复
  const mo = new MutationObserver(() => {
    if (!root.classList.contains('dark')) root.classList.add('dark')
  })
  mo.observe(root, { attributes: true, attributeFilter: ['class'] })
})
