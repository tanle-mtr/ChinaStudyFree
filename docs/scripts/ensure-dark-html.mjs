/**
 * SSG 后处理：为 dist 下所有预渲染 HTML 的 <html> 标签写入 class="dark"，
 * 确保 Shiki 代码块在 JS 水合之前第一帧就是 github-dark 配色。
 * 由 package.json build 在 valaxy build --ssg 之后自动调用。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '..', 'dist')

function walk(dir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (entry.name.endsWith('.html')) out.push(full)
  }
  return out
}

const files = walk(distDir)
let touched = 0
for (const file of files) {
  const html = fs.readFileSync(file, 'utf-8')
  const next = html.replace(/<html([^>]*)>/, (match, attrs) => {
    const clsMatch = attrs.match(/\sclass=(["'])(.*?)\1/)
    if (clsMatch) {
      if (clsMatch[2].split(/\s+/).includes('dark')) return match
      const merged = `${clsMatch[2]} dark`.trim()
      return `<html${attrs.replace(clsMatch[0], ` class="${merged}"`)}>`
    }
    return `<html class="dark"${attrs}>`
  })
  if (next !== html) {
    fs.writeFileSync(file, next, 'utf-8')
    touched++
  }
}
console.log(`[dark-html] Added class="dark" to ${touched}/${files.length} HTML files`)
