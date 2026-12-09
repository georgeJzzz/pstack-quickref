import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'

const docs = new URL('../docs/', import.meta.url)
const dist = new URL('.vitepress/dist/', docs)
const home = await readFile(new URL('index.html', dist), 'utf8')
const base = new URL(`${(process.argv[2] || '/').replace(/\/$/, '')}/`, 'http://localhost')
const links = [...home.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => new URL(match[1], base))
const commands = JSON.parse(await readFile(new URL('data/commands.json', docs), 'utf8'))
const playbooks = JSON.parse(await readFile(new URL('data/playbooks.json', docs), 'utf8'))

assert.deepEqual(commands.filter(command => command.autoTrigger).map(command => command.id), ['setup-pstack'], '当前版本只有 setup-pstack 支持自然语言自动触发')
const dependenciesOf = id => commands.find(command => command.id === id).calls.map(call => call.id)
assert.ok(dependenciesOf('teach').includes('how'), 'teach 在解释运行机制时使用 how')
assert.ok(!dependenciesOf('how').includes('teach'), '调用方不是当前 skill 的依赖')
const ids = commands.map(command => command.id)
assert.equal(ids.length, 60, '应有 60 条命令')
assert.equal(new Set(ids).size, ids.length, '命令 id 不应重复')
for (const command of commands) {
  assert.ok(command.zh && command.en && command.en !== '>-', command.id)
  assert.ok(command.example.startsWith(`/pstack:${command.id} `), command.id)
  assert.ok(home.includes(command.example), `首页未展示完整示例：${command.id}`)
  for (const source of Object.values(command.sources).filter(Boolean)) {
    assert.ok(home.includes(source), `缺少来源：${source}`)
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

const playbookIds = playbooks.map(playbook => playbook.id)
assert.equal(new Set(playbookIds).size, playbookIds.length, '流程 id 不应重复')
for (const playbook of playbooks) {
  for (const key of ['id', 'group', 'title', 'when', 'output']) {
    assert.ok(typeof playbook[key] === 'string' && playbook[key].trim(), `流程 ${playbook.id || '?'} 缺少 ${key}`)
  }
  assert.ok(Array.isArray(playbook.skills), `流程 ${playbook.id} 的 skills 应为数组`)
}

const components = new URL('.vitepress/theme/components/', docs)
for (const file of (await readdir(components)).filter(name => name.endsWith('.vue'))) {
  const source = await readFile(new URL(file, components), 'utf8')
  const styles = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n')
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(styles), `${file} 的样式包含硬编码颜色`)
  for (const [, specifier] of source.matchAll(/from '([^']+)'/g)) {
    const allowed = ['vue', 'vitepress'].includes(specifier) ||
      specifier.startsWith('../../../data/') || specifier.startsWith('../composables/')
    assert.ok(allowed, `${file} 导入了不允许的模块：${specifier}`)
  }
}

for (const link of links.filter(link => link.origin === base.origin && /\.(?:js|css|woff2)$/.test(link.pathname))) {
  assert.ok(link.pathname.startsWith(base.pathname), `资源不在站点目录下：${link.pathname}`)
  const file = new URL(link.pathname.slice(base.pathname.length), dist)
  assert.ok((await stat(file)).isFile(), `资源不存在：${file.pathname}`)
}
console.log(`通过：${ids.length} 条命令、${playbooks.length} 条流程、首页用法示例与来源、组件样式与导入边界，以及 ${base.pathname} 下的静态资源。`)
