import assert from 'node:assert/strict'
import playbooks from '../docs/data/playbooks.json' with { type: 'json' }
import scenarios from '../docs/data/scenarios.json' with { type: 'json' }
import samples from './match-cases.json' with { type: 'json' }
import { rankPlaybooks } from '../docs/data/match.mjs'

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
if (failures.length) console.table(failures)
assert.deepEqual(failures, [], '检查首选流程的变化')
