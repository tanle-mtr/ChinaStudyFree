import { defineAppSetup } from 'valaxy'
import './transitions.css'

/**
 * 文档站客户端注入：只加过渡动画，不改主题行为。
 * Valaxy 会自动合并主题的 setup/main.ts 与本文件的副作用导入。
 */
export default defineAppSetup(() => {
  // 样式即全部逻辑，无需额外运行时代码
})
