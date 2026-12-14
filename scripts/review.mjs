import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import baseline from '../docs/data/baseline.json' with { type: 'json' }
import commands from '../docs/data/commands.json' with { type: 'json' }
import playbooks from '../docs/data/playbooks.json' with { type: 'json' }

import tools from '../docs/data/tools.json' with { type: 'json' }
import principles from '../docs/data/principles.json' with { type: 'json' }
import scenarios from '../docs/data/scenarios.json' with { type: 'json' }

export const reviewFile = new URL('./reviewed.json', import.meta.url)
export const digest = text => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex')
export const rows = new Map([
  ...commands.map(row => [`skills/${row.id}/SKILL.md`, { ...row, guide: tools[row.id] || principles[row.id] }]),
  ...playbooks.map(row => [`skills/poteto-mode/playbooks/${row.id}.md`, { ...row, guide: scenarios[row.id] }])
])

export function reviewedData() {
  return Object.fromEntries([...rows].map(([path, row]) => [path, digest(JSON.stringify(row))]))
}

export function checkReview(sources) {
  const reviewed = JSON.parse(readFileSync(reviewFile, 'utf8'))
  const changes = []
  if (JSON.stringify(baseline) !== JSON.stringify(reviewed.baseline)) changes.push('版本基线已变动')
  for (const [key, current] of Object.entries({ data: reviewedData(), ...sources })) {
    const before = reviewed[key]
    for (const path of new Set([...Object.keys(before), ...Object.keys(current)])) {
      if (before[path] === current[path]) continue
      const change = !before[path] ? '新增' : !current[path] ? '移除' : '变更'
      changes.push(`${key} ${change} ${path}`)
    }
  }
  if (changes.length) throw new Error('以下内容需要核对：\n' + changes.join('\n'))
}
