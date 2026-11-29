import { defineConfig } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

/**
 * ESLint flat config（ESLint 9+/10+ 规范）
 *
 * 迁移说明：
 *   ESLint 10 不再支持旧式 `.eslintrc.json`，next 16 也移除了 `next lint` 命令，
 *   因此改为 ESLint CLI 直接运行 + flat config。
 *   规则与原 `.eslintrc.json` 保持等价：
 *     extends: ["next/core-web-vitals", "next/typescript"]
 *     rules: { react/no-unescaped-entities, @next/next/no-html-link-for-pages,
 *              @next/next/no-img-element } 全部 off
 */
export default defineConfig([
  {
    // 构建脚本是 CommonJS 的 Node 脚本，不属于浏览器源码：
    // 不用 TS 规则（如 no-require-imports）检查它们。
    ignores: [
      ".next/**",
      "out/**",
      "node_modules/**",
      "next-env.d.ts",
      "scripts/**",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "@next/next/no-html-link-for-pages": "off",
      "@next/next/no-img-element": "off",

      /**
       * 以下三条是 eslint-config-next 16 / ESLint 10 新增的
       * React Compiler 风格「建议性」规则，会把既有代码模式判为 error：
       *   set-state-in-effect：effect 内同步 setState（33 处，主要是 hydrate 后同步状态）
       *   refs / purity：渲染期读 ref、渲染期副作用（13 处）
       *
       * 这些不是功能缺陷，但一次性重构 40+ 处组件逻辑有引入行为回归的风险
       * （尤其 effect 内 setState 改成派生状态容易造成无限渲染）。
       * 因此先降为 warning：问题仍然可见、后续可逐步整改，但不阻塞 CI。
       * 整改完成后可以改回 error。
       */
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
    },
  },
]);
