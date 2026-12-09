import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'

const dist = new URL('../docs/.vitepress/dist/', import.meta.url)
const home = await readFile(new URL('index.html', dist), 'utf8')
const base = new URL(`${(process.argv[2] || '/').replace(/\/$/, '')}/`, 'http://localhost')
const links = [...home.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => new URL(match[1], base))
const legacy = await readFile(new URL('../pstack-cheatsheet.html', import.meta.url), 'utf8')
const commands = JSON.parse(await readFile(new URL('../docs/commands.json', import.meta.url), 'utf8'))
const sourceLinks = new Set(commands.flatMap(command => [command.sources.en, command.sources.zh, command.evidence]).filter(Boolean))
for (const [, url] of legacy.matchAll(/href="(https:\/\/github\.com\/[^"<>]+)"/g)) {
  assert.ok(sourceLinks.has(url), `旧版来源未迁移：${url}`)
}
assert.deepEqual(commands.filter(command => command.autoTrigger).map(command => command.id), ['setup-pstack'], '当前版本只有 setup-pstack 支持自然语言自动触发')
const dependenciesOf = id => commands.find(command => command.id === id).calls.map(call => call.id)
assert.ok(dependenciesOf('teach').includes('how'), 'teach 在解释运行机制时使用 how')
assert.ok(!dependenciesOf('how').includes('teach'), '调用方不是当前 skill 的依赖')
const ids = commands.map(command => command.id)
assert.equal(new Set(ids).size, 60, '应有 60 条不同的命令')
assert.deepEqual([...ids].sort(), [...legacy.matchAll(/<td><code>\/pstack:([^<]+)<\/code>/g)].map(match => match[1]).sort())
for (const command of commands) {
  assert.ok(command.zh && command.en && command.en !== '>-', command.id)
  assert.ok(command.example.startsWith(`/pstack:${command.id} `), command.id)
  assert.ok(home.includes(command.example), `首页未展示完整示例：${command.id}`)
  for (const source of Object.values(command.sources).filter(Boolean)) {
    assert.ok(legacy.includes(source) && home.includes(source), `缺少来源：${source}`)
  }
  if (command.evidence) assert.ok(home.includes(command.evidence), `缺少流程调用出处：${command.id}`)
  const article = home.match(new RegExp(`<article\\b[^>]*aria-labelledby="${command.id}"[^>]*>([\\s\\S]*?)</article>`))?.[1]
  assert.ok(article, `未渲染条目：${command.id}`)
  const dependencies = [...article.matchAll(/href="#([^"]+)"/g)].map(match => match[1]).filter(id => id !== command.id)
  assert.deepEqual(dependencies, command.calls.map(call => call.id), `${command.id} 只应链接到自身使用的技能`)
  for (const call of command.calls) {
    assert.ok(ids.includes(call.id) && call.note?.trim(), `未知技能或缺少使用条件：${command.id} → ${call.id}`)
  }
}
for (const link of links.filter(link => link.origin === base.origin && /\.(?:js|css|woff2)$/.test(link.pathname))) {
  assert.ok(link.pathname.startsWith(base.pathname), `资源不在站点目录下：${link.pathname}`)
  const file = new URL(link.pathname.slice(base.pathname.length), dist)
  assert.ok((await stat(file)).isFile(), `资源不存在：${file.pathname}`)
}
assert.deepEqual(await readFile(new URL('pstack-cheatsheet.html', dist)), await readFile(new URL('../pstack-cheatsheet.html', import.meta.url)))
console.log(`通过：${ids.length} 条命令、首页用法示例、来源和引用目标、${base.pathname} 下的静态资源及旧版页面。`)
