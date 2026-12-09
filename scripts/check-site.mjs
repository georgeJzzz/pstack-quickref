import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'

const dist = new URL('../docs/.vitepress/dist/', import.meta.url)
const home = await readFile(new URL('index.html', dist), 'utf8')
const base = new URL(`${(process.argv[2] || '/').replace(/\/$/, '')}/`, 'http://localhost')
const links = [...home.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => new URL(match[1], base))
const attachment = new URL('pstack-cheatsheet.html', base)
assert.ok(links.some(link => link.href === attachment.href), `首页缺少链接 ${attachment.pathname}`)
for (const link of links.filter(link => link.origin === base.origin && /\.(?:js|css|woff2)$/.test(link.pathname))) {
  assert.ok(link.pathname.startsWith(base.pathname), `资源不在站点目录下：${link.pathname}`)
  const file = new URL(link.pathname.slice(base.pathname.length), dist)
  assert.ok((await stat(file)).isFile(), `资源不存在：${file.pathname}`)
}
assert.deepEqual(await readFile(new URL('pstack-cheatsheet.html', dist)), await readFile(new URL('../pstack-cheatsheet.html', import.meta.url)))
console.log(`通过：首页链接 ${attachment.pathname}，静态资源存在，速查表与源文件逐字节一致。`)
