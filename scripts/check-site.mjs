import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'

const docs = new URL('../docs/', import.meta.url)
const dist = new URL('.vitepress/dist/', docs)
const home = await readFile(new URL('index.html', dist), 'utf8')
const base = new URL(`${(process.argv[2] || '/').replace(/\/$/, '')}/`, 'http://localhost')
const links = [...home.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => new URL(match[1], base))
const commands = JSON.parse(await readFile(new URL('data/commands.json', docs), 'utf8'))
const playbooks = JSON.parse(await readFile(new URL('data/playbooks.json', docs), 'utf8'))
const playbooksHtml = await readFile(new URL('playbooks.html', dist), 'utf8')
const zhSkills = 'https://github.com/georgeJzzz/pstack-zh/blob/main/pstack/skills'

assert.deepEqual(commands.filter(command => command.autoTrigger).map(command => command.id), ['setup-pstack'], '当前版本只有 setup-pstack 支持自然语言自动触发')
const dependenciesOf = id => commands.find(command => command.id === id).calls.map(call => call.id)
assert.ok(dependenciesOf('teach').includes('how'), 'teach 在解释运行机制时使用 how')
assert.ok(!dependenciesOf('how').includes('teach'), '调用方不是当前 skill 的依赖')
const ids = commands.map(command => command.id)
assert.equal(ids.length, 60, '应有 60 条命令')
assert.equal(new Set(ids).size, ids.length, '命令 id 不应重复')
for (const command of commands) {
  assert.ok(command.zh && command.en && command.en !== '>-', command.id)
  assert.equal(command.sources.zh, `${zhSkills}/${command.id}/SKILL.md`, `命令中文来源错误：${command.id}`)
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
  const article = playbooksHtml.match(new RegExp(`<article\\b[^>]*id="${playbook.id}"[^>]*>([\\s\\S]*?)</article>`))?.[1]
  assert.ok(article, `未渲染流程：${playbook.id}`)
  if (playbook.id === 'orchestrate') {
    assert.ok(article.includes('暂无原文') && !article.includes('href="https://github.com/'), 'orchestrate 暂无对应原文')
  } else {
    assert.ok(article.includes(`href="${zhSkills}/poteto-mode/playbooks/${playbook.id}.md"`), `流程中文来源错误：${playbook.id}`)
  }
}

const changelog = JSON.parse(await readFile(new URL('data/changelog.json', docs), 'utf8'))
const changelogHtml = await readFile(new URL('changelog.html', dist), 'utf8')
const entryTypes = new Set(['site', 'command', 'playbook', 'fix'])
const changelogIds = changelog.map(entry => entry.id)
assert.equal(new Set(changelogIds).size, changelogIds.length, '更新记录 id 不应重复')
for (const entry of changelog) {
  assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/, `更新记录 ${entry.id} 的日期格式不正确`)
  assert.ok(entryTypes.has(entry.type), `更新记录 ${entry.id} 的类型未知`)
  assert.ok(entry.title?.trim() && entry.summary?.trim(), `更新记录 ${entry.id} 缺少标题或说明`)
  for (const id of entry.commands || []) assert.ok(ids.includes(id), `更新记录 ${entry.id} 引用了未知命令 ${id}`)
  for (const id of entry.playbooks || []) assert.ok(playbookIds.includes(id), `更新记录 ${entry.id} 引用了未知流程 ${id}`)
  for (const link of entry.links || []) assert.ok(/^https?:\/\//.test(link.href) && link.label, `更新记录 ${entry.id} 的链接无效`)
  assert.ok(changelogHtml.includes(`id="${entry.id}"`), `更新日志未渲染记录：${entry.id}`)
  assert.ok(changelogHtml.includes(entry.title), `更新日志缺少标题：${entry.id}`)
}
assert.ok(home.includes('/changelog'), '首页导航缺少更新日志')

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
console.log(`通过：${ids.length} 条命令、${playbooks.length} 条流程、${changelog.length} 条更新记录、首页用法示例与来源、组件样式与导入边界，以及 ${base.pathname} 下的静态资源。`)
