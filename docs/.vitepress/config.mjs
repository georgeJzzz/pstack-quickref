import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'pstack 文档',
  description: 'pstack 中英命令速查表',
  base: `${(process.env.PAGES_BASE_PATH || '').replace(/\/$/, '')}/`,
  vite: { resolve: { preserveSymlinks: process.platform === 'win32' } },
  themeConfig: {
    externalLinkIcon: false,
    returnToTopLabel: '回到顶部',
    darkModeSwitchLabel: '深色模式',
    sidebarMenuLabel: '目录',
    nav: [
      { text: '命令速查', link: '/' },
      { text: '主流程图解', link: '/guide' },
      { text: '场景试算', link: '/scenarios' },
      { text: 'Playbook 目录', link: '/playbooks' },
      { text: '工程原则', link: '/principles' },
      { text: '更新日志', link: '/changelog' }
    ]
  }
})
