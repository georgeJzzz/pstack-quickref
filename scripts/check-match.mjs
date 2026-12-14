import assert from 'node:assert/strict'
import playbooks from '../docs/data/playbooks.json' with { type: 'json' }
import scenarios from '../docs/data/scenarios.json' with { type: 'json' }
import samples from './match-cases.json' with { type: 'json' }
import { rankPlaybooks } from '../docs/data/match.mjs'
import { formatCommand, searchCommands } from '../docs/data/command-format.mjs'
import commands from '../docs/data/commands.json' with { type: 'json' }

assert.deepEqual(Object.keys(samples).sort(), playbooks.map(row => row.id).sort())
for (const row of playbooks) {
  for (const query of [row.id, row.title, scenarios[row.id].sample]) {
    assert.equal(rankPlaybooks(query)[0]?.row.id, row.id, query)
  }
}
const failures = []
for (const lang of ['zh', 'en']) {
  let literal = 0
  let ranked = 0
  for (const [id, pair] of Object.entries(samples)) {
    const query = pair[lang]
    assert.ok(query && query !== scenarios[id].sample)
    const lower = query.toLowerCase()
    const direct = playbooks.find(row => [row.title, row.id, row.id.replaceAll('-', ' ')].some(s => lower.includes(s)))
    if (direct?.id === id) literal++
    const result = rankPlaybooks(query)[0]?.row.id
    if (result === id) ranked++
    else failures.push({ query, id, result })
  }
  console.log(lang, '按名称包含', literal, '按场景首选', ranked, '样本数', playbooks.length)
}
for (const text of ['', '？？', '随便看看', 'help me please', 'PR', '750ms', '希望做得更好', '请不要合并 PR']) {
  assert.deepEqual(rankPlaybooks(text), [], text)
}
for (const [text, expected] of [
  ['修复滚动卡顿的 bug', ['bug-fix', 'perf-issue']],
  ['调查正在运行的进程，也分析现有 trace 文件', ['runtime-forensics','trace-forensics']],
  ['prototype a feature or implement it now', ['prototype','feature']]
]) {
  const results = rankPlaybooks(text).slice(0, 4).map(hit => hit.row.id)
  for (const id of expected) assert.ok(results.includes(id), text)
}
assert.equal(rankPlaybooks('页面每隔 750ms 自动滚动，帮我复现并修复')[0]?.row.id, 'bug-fix')
const diagnostic = ['feature', 'bug-fix', 'shipping', 'autopilot-full']
const noMerge = ['shipping', 'autopilot-full']
const intents = [
  ['只读解释这个功能是怎么实现的，不改代码', 'investigation', diagnostic],
  ['这个页面是如何实现的？', 'investigation', diagnostic],
  ['不要修复，只解释为什么报错', 'investigation', diagnostic],
  ['只排查这个 bug，不要改代码', 'investigation', diagnostic],
  ['测试失败了，先定位原因', 'investigation', diagnostic],
  ['仅验证修复是否生效，不要修改代码', 'investigation', diagnostic],
  ['请验证修复是否生效', 'investigation', diagnostic],
  ['我只想知道为什么报错', 'investigation', diagnostic],
  ['为什么保存时会崩溃？', 'investigation', diagnostic],
  ['先别改，排查这个 bug', 'investigation', diagnostic],
  ['分析这个 bug 的原因，暂不修改', 'investigation', diagnostic],
  ['帮我查明这个 bug 的原因', 'investigation', diagnostic],
  ['看下这个 bug 是怎么产生的', 'investigation', diagnostic],
  ['只读分析已有 trace 文件', 'trace-forensics', diagnostic],
  ['Explain why this bug occurs, do not fix it', 'investigation', diagnostic],
  ['Only investigate the regression, no changes', 'investigation', diagnostic],
  ['Read-only: how does this feature implement sorting?', 'investigation', diagnostic],
  ['只看 CI 失败原因，不要自动合并 PR', 'babysit', noMerge],
  ['只看 PR 为什么失败，别自动合并', 'investigation', noMerge],
  ['Do not auto-merge the PR, only check CI.', 'babysit', noMerge],
  ['检查 CI，禁止合入 PR', 'babysit', noMerge],
  ['不要替我自动合并 PR，检查 CI', 'babysit', noMerge],
  ['检查 CI，禁止执行自动合并 PR', 'babysit', noMerge],
  ['探索', 'investigation'], ['编写代码', 'feature'],
  ['调试失败问题', 'investigation'], ['测试失败', 'investigation'],
  ['修复失败的测试', 'bug-fix'], ['实现只读模式', 'feature'],
  ['新增一个只读用户角色', 'feature'],
  ['分析为什么报错，之后修复', 'bug-fix'],
  ['Refactor without changing behavior', 'refactoring'],
  ['新增文件导出功能，解释为什么这样实现', 'feature'],
  ['先调查再修复测试失败', 'bug-fix'],
  ['不修改接口签名，重构校验器', 'refactoring'],
  ['检查 CI，不要自动合并，修复这个 bug', 'bug-fix', noMerge],
  ['帮我实现一个导出功能', 'feature'],
  ['自动合并已授权的独立 PR', 'autopilot-full'],
  ['搭建依赖栈，交给我合并', 'autopilot-stack', noMerge]
]
for (const [query, expected, forbidden = []] of intents) {
  const ids = rankPlaybooks(query).map(hit => hit.row.id)
  if (ids[0] !== expected || ids.some(id => forbidden.includes(id))) {
    failures.push({ query, id: expected, result: ids.join(', ') })
  }
}
for (const [query, id] of [
  ['探索', 'how'], ['代码探索', 'how'], ['编写代码', 'poteto-mode'],
  ['测试失败', 'principle-fix-root-causes'], ['调试失败问题', 'principle-fix-root-causes'],
  ['审查', 'interrogate'], ['代码审查', 'interrogate']
]) {
  const result = searchCommands(commands, query)[0]?.id
  if (result !== id) failures.push({ query, id, result })
}
for (const command of commands) {
  for (const host of ['claude', 'cursor']) {
    for (const value of ['/pstack:' + command.id, command.example]) {
      const query = formatCommand(value, host)
      assert.deepEqual(searchCommands(commands, query).map(item => item.id), [command.id], query)
    }
  }
}
if (failures.length) console.table(failures)
assert.deepEqual(failures, [], '检查首选流程的变化')
console.log('意图与约束', intents.length, '条，命令名及示例', commands.length * 4, '条')
