import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import baseline from '../docs/data/baseline.json' with { type: 'json' }
import { checkReview, digest, reviewedData, reviewFile, rows } from './review.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const english = resolve(process.env.PSTACK_UPSTREAM || resolve(root, 'plugins'))
const chinese = resolve(process.env.PSTACK_ZH || resolve(root, 'pstack-zh'))
const errors = []
const read = file => readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))

function inspect(repo, expected) {
  const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
  const head = git('rev-parse', 'HEAD')
  if (head !== expected) errors.push(`${repo} 当前提交为 ${head}，基线为 ${expected}`)
  if (git('status', '--porcelain', '--', 'pstack', 'translation-version.json')) errors.push(`${repo} 有未提交的来源变动`)
  const dir = resolve(repo, 'pstack')
  const paths = ['.cursor-plugin/plugin.json', 'docs/harness/claude-code.md', 'README.md']
  for (const id of readdirSync(resolve(dir, 'skills'))) {
    const path = `skills/${id}/SKILL.md`
    if (existsSync(resolve(dir, path))) paths.push(path)
  }
  const folder = 'skills/poteto-mode/playbooks'
  for (const name of readdirSync(resolve(dir, folder))) {
    if (name.endsWith('.md')) paths.push(`${folder}/${name}`)
  }
  const hashes = {}
  for (const path of paths.sort()) {
    hashes[path] = digest(read(resolve(dir, path)))
    if (path.startsWith('skills/') && !rows.has(path)) errors.push(`速查站未收录 ${path}`)
  }
  for (const path of rows.keys()) {
    if (!hashes[path]) errors.push(`${repo} 缺少 ${path}`)
  }
  return hashes
}

const en = inspect(english, baseline.upstream)
const zh = inspect(chinese, baseline.translation)
const translation = json(resolve(chinese, 'translation-version.json'))
const plugin = json(resolve(english, 'pstack/.cursor-plugin/plugin.json'))
if (plugin.version !== baseline.version || translation.upstreamPluginVersion !== baseline.version ||
    translation.upstreamCommit !== baseline.upstream) errors.push('插件版本或翻译对应的上游提交与基线不一致')
for (const [path, row] of rows) {
  const file = translation.files[`pstack/${path}`]
  if (file?.sourceSha256 !== en[path] || file?.translationSha256 !== zh[path]) errors.push(`翻译清单与原文不符 ${path}`)
  if (!en[path] || !row.calls) continue
  const lines = read(resolve(english, 'pstack', path)).split('\n')
  for (const link of [...row.calls, ...(row.related || []), ...(row.externalSkills || [])]) {
    const line = lines[link.line - 1]
    if (!line?.trim()) errors.push(`引用行无效 ${path}#L${link.line}`)
  }
  for (const link of [...row.calls, ...(row.related || [])]) {
    const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '')
    const name = normalize(link.id.replace(/^principle-/, ''))
    if (!normalize(lines[link.line - 1] || '').includes(name)) {
      errors.push(`引用行未找到 ${link.id}，请核对 ${path}#L${link.line}`)
    }
  }
}
const record = process.argv.includes('--record')
if (!record) {
  try { checkReview({ en, zh }) } catch (error) { errors.push(error.message) }
}
if (errors.length) {
  console.error([...new Set(errors)].join('\n'))
  process.exitCode = 1
} else {
  if (record) writeFileSync(reviewFile, JSON.stringify({ baseline, data: reviewedData(), en, zh }, null, 2) + '\n')
  console.log(`pstack ${baseline.version}，${rows.size} 条速查数据与中英文文件${record ? '已记录' : '符合核对记录'}。`)
}
