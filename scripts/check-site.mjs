import assert from 'node:assert/strict'
import { readdir, readFile, stat } from 'node:fs/promises'
import baseline from '../docs/data/baseline.json' with { type: 'json' }
import { stepSource, workflowSources } from '../docs/data/relations.mjs'
import { formatCommand, searchCommands } from '../docs/data/command-format.mjs'
import tools from '../docs/data/tools.json' with { type: 'json' }
import principles from '../docs/data/principles.json' with { type: 'json' }
import scenarios from '../docs/data/scenarios.json' with { type: 'json' }
import { groups, correction } from '../docs/data/guide.mjs'
import { checkReview } from './review.mjs'

const docs = new URL('../docs/', import.meta.url)
const dist = new URL('.vitepress/dist/', docs)
const home = await readFile(new URL('index.html', dist), 'utf8')
const base = new URL(`${(process.argv[2] || '/').replace(/\/$/, '')}/`, 'http://localhost')
const links = [...home.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => new URL(match[1], base))
const commands = JSON.parse(await readFile(new URL('data/commands.json', docs), 'utf8'))
const playbooks = JSON.parse(await readFile(new URL('data/playbooks.json', docs), 'utf8'))
const playbooksHtml = await readFile(new URL('playbooks.html', dist), 'utf8')
const zhSkills = `https://github.com/georgeJzzz/pstack-zh/blob/${baseline.translation}/pstack/skills`
const enSkills = `https://github.com/cursor/plugins/blob/${baseline.upstream}/pstack/skills`
for (const commit of [baseline.upstream, baseline.translation]) assert.match(commit, /^[a-f0-9]{40}$/)
assert.match(baseline.checked, /^\d{4}-\d{2}-\d{2}$/)
for (const page of [home, playbooksHtml]) {
  assert.ok(page.includes(baseline.version) && page.includes(baseline.checked), '未展示版本或核对日期')
  assert.ok(page.includes('aria-label="命令环境"'), '缺少命令环境切换')
}

assert.deepEqual(commands.filter(command => command.autoTrigger).map(command => command.id), ['setup-pstack'], '当前版本只有 setup-pstack 支持自然语言自动触发')
const dependenciesOf = id => commands.find(command => command.id === id).calls.map(call => call.id)
const workflows = workflowSources(commands, playbooks)
assert.deepEqual(dependenciesOf('architect'), ['arena'])
assert.deepEqual(dependenciesOf('reflect'), [])
assert.ok(!workflows.has('bro'), '借用 bro 的文风不算调用')
assert.ok(workflows.has('tdd'), 'bug-fix 的条件步骤应计入流程调用')
assert.ok(dependenciesOf('teach').includes('how'), 'teach 在解释运行机制时使用 how')
assert.ok(!dependenciesOf('how').includes('teach'), '调用方不是当前 skill 的依赖')
const ids = commands.map(command => command.id)
assert.ok(ids.length > 0, '命令表不能为空')
assert.equal(new Set(ids).size, ids.length, '命令 id 不应重复')
for (const command of commands) {
  assert.match(command.id, /^[a-z0-9-]+$/)
  assert.ok(command.zh?.trim() && command.en?.trim() && command.en !== '>-', command.id)
  const prefix = `/pstack:${command.id} `
  assert.ok(command.example.startsWith(prefix) && command.example.slice(prefix.length).trim(), `示例缺少参数或命令错误：${command.id}`)
  const cursor = formatCommand(command.example, 'cursor')
  assert.equal(cursor, `/${command.id} ${command.example.slice(prefix.length)}`)
  for (const query of [`/pstack:${command.id}`, `/${command.id}`, command.example, cursor]) {
    assert.equal(searchCommands(commands, query)[0]?.id, command.id, `搜索未命中：${query}`)
  }
  const article = home.match(new RegExp(`<article\\b[^>]*aria-labelledby="${command.id}"[^>]*>([\\s\\S]*?)</article>`))?.[1]
  assert.ok(article, `未渲染条目：${command.id}`)
  assert.ok(article.includes(command.example), `未展示完整示例：${command.id}`)
  if (command.hostNote) assert.ok(article.includes(command.hostNote), `缺少环境说明：${command.id}`)
  for (const root of [zhSkills, enSkills]) {
    assert.ok(article.includes(`href="${root}/${command.id}/SKILL.md"`), `命令来源错误：${command.id}`)
  }
  const references = article.split('class="references-block"')[1]
  const dependencies = [...references.matchAll(/href="#([^"]+)"/g)].map(match => match[1]).filter(id => id !== command.id)
  const links = [...command.calls, ...(command.related || [])].map(link => link.id)
  assert.deepEqual(dependencies, links, `${command.id} 的调用与参考链接不一致`)
  assert.ok(links.every(id => ids.includes(id)) && new Set(links).size === links.length, `${command.id} 包含未知或重复的技能`)
  const evidence = workflows.get(command.id)
  assert.equal(article.includes('>流程调用</a>'), Boolean(evidence), `${command.id} 的流程调用标签错误`)
  if (evidence) assert.ok(article.includes(`href="${evidence}"`), `缺少流程调用出处：${command.id}`)
  for (const link of [...command.calls, ...(command.externalSkills || []), ...(command.related || [])]) {
    assert.ok(link.note?.trim() && Number.isInteger(link.line) && link.line > 0, `缺少条件或出处：${command.id} → ${link.id}`)
    assert.ok(article.includes(`href="${stepSource(command.id, link.line)}"`), `未展示出处：${command.id} → ${link.id}`)
  }
}

const playbookIds = playbooks.map(playbook => playbook.id)
assert.ok(!playbookIds.includes('orchestrate'), 'orchestrate 是独立插件')
const skillsOf = id => playbooks.find(playbook => playbook.id === id).skills
assert.deepEqual(skillsOf('multi-phase-plan'), ['principle-sequence-verifiable-units'])
assert.deepEqual(skillsOf('opening-a-pr'), ['deslop'])
assert.ok(!playbooks.some(playbook => playbook.skills.includes('how')), '追踪代码本身并不要求执行 how')
assert.equal(new Set(playbookIds).size, playbookIds.length, '流程 id 不应重复')
for (const playbook of playbooks) {
  for (const key of ['id', 'group', 'title', 'when', 'output']) {
    assert.ok(typeof playbook[key] === 'string' && playbook[key].trim(), `流程 ${playbook.id || '?'} 缺少 ${key}`)
  }
  assert.ok(Array.isArray(playbook.skills), `流程 ${playbook.id} 的 skills 应为数组`)
  assert.equal(new Set(playbook.skills).size, playbook.skills.length, `技能重复：${playbook.id}`)
  const article = playbooksHtml.match(new RegExp(`<article\\b[^>]*id="${playbook.id}"[^>]*>([\\s\\S]*?)</article>`))?.[1]
  assert.ok(article, `未渲染流程：${playbook.id}`)
  if (playbook.skillNote) assert.ok(article.includes(playbook.skillNote), `缺少执行条件：${playbook.id}`)
  for (const id of playbook.skills) {
    assert.ok(ids.includes(id) || ['create-skill', 'deslop', 'control-ui', 'control-cli'].includes(id), `未知技能：${playbook.id} → ${id}`)
    assert.ok(article.includes(ids.includes(id) ? `/#${id}"` : `${id}（表外）`), `未展示技能：${playbook.id} → ${id}`)
  }
  if (playbook.hostNote) assert.ok(article.includes(playbook.hostNote), `缺少环境说明：${playbook.id}`)
  for (const root of [zhSkills, enSkills]) {
    assert.ok(article.includes(`href="${root}/poteto-mode/playbooks/${playbook.id}.md"`), `流程来源错误：${playbook.id}`)
  }
}
assert.deepEqual(Object.keys(tools).sort(), commands.filter(c => c.kind === 'tool').map(c => c.id).sort())
assert.deepEqual(Object.keys(principles).sort(), commands.filter(c => c.kind === 'principle').map(c => c.id).sort())
assert.deepEqual(Object.keys(scenarios).sort(), [...playbookIds].sort())
const pages = { '': home, 'playbooks.html': playbooksHtml }
for (const slug of ['guide', 'scenarios', 'principles']) {
  const html = await readFile(new URL(slug + '.html', dist), 'utf8')
  assert.ok(html.includes(baseline.version) && html.includes('aria-label="命令环境"'), slug)
  pages[slug + '.html'] = html
}
for (const [id, info] of Object.entries(tools)) {
  assert.ok(tools[info.compare] && info.title && info.input && info.output && info.difference, id)
}
for (const [id, info] of Object.entries(principles)) {
  assert.ok(groups[info.group] && info.title && info.when && info.pitfall && info.action && scenarios[info.scenario], id)
  assert.ok(pages['principles.html'].includes(correction(id)), id)
}
for (const [id, info] of Object.entries(scenarios)) {
  assert.ok(info.steps.length && info.steps.every(Boolean) && info.sample && info.check, id)
  assert.ok(info.related.length && info.related.every(key => scenarios[key]), id)
  assert.ok(pages['scenarios.html'].includes(id), id)
}
checkReview()

const changelog = JSON.parse(await readFile(new URL('data/changelog.json', docs), 'utf8'))
const changelogHtml = await readFile(new URL('changelog.html', dist), 'utf8')
pages['changelog.html'] = changelogHtml
for (const [path, html] of Object.entries(pages)) {
  const url = new URL(path, base)
  if (path) {
    for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) links.push(new URL(match[1], url))
  }
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const link = new URL(href, url)
    if (link.origin !== base.origin) continue
    const target = link.pathname.slice(base.pathname.length)
    assert.ok(link.pathname.startsWith(base.pathname) && Object.hasOwn(pages, target), path + ' → ' + href)
    const id = link.hash.slice(1)
    if (!id || (target === 'scenarios.html' && playbookIds.includes(id))) continue
    assert.ok(pages[target].includes('id="' + id + '"'), '锚点不存在 ' + path + ' → ' + href)
  }
}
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
    const allowed = ['vue', 'vitepress', './HostGuide.vue', './CopyButton.vue', './CommandDetail.vue'].includes(specifier) ||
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
