import { copyFileSync, mkdirSync } from 'node:fs'
import { defineConfig } from 'vitepress'

const publicDir = new URL('./public/', import.meta.url)
mkdirSync(publicDir, { recursive: true })
copyFileSync(
  new URL('../../pstack-cheatsheet.html', import.meta.url),
  new URL('pstack-cheatsheet.html', publicDir)
)

export default defineConfig({
  lang: 'zh-CN',
  title: 'pstack 文档',
  description: 'pstack 中英命令速查表',
  base: `${(process.env.PAGES_BASE_PATH || '').replace(/\/$/, '')}/`,
  vite: { publicDir: '.vitepress/public', resolve: { preserveSymlinks: process.platform === 'win32' } },
  themeConfig: { externalLinkIcon: false }
})
