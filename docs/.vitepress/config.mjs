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
      {
        component: 'SplitNav',
        props: {
          text: '命令速查',
          items: [
            { text: 'pstack 命令速查', slug: 'index' },
            { text: 'playbook 速查', slug: 'playbooks' },
            { text: 'principle 速查', slug: 'principles' }
          ]
        }
      },
      {
        component: 'SplitNav',
        props: {
          text: '流程图解',
          items: [
            { text: '场景试算', slug: 'scenarios' },
            { text: '主流程图解', slug: 'guide' }
          ]
        }
      },
      { text: '更新日志', link: '/changelog' }
    ]
  }
})
