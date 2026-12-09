import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'pstack 文档',
  description: 'pstack 中英命令速查表',
  base: `${(process.env.PAGES_BASE_PATH || '').replace(/\/$/, '')}/`,
  vite: { resolve: { preserveSymlinks: process.platform === 'win32' } },
  themeConfig: { externalLinkIcon: false, nav: [{ text: '命令速查', link: '/' }, { text: 'Playbook 速查', link: '/playbooks' }, { text: '更新日志', link: '/changelog' }] }
})
