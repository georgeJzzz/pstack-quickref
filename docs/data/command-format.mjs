import { titleOf } from './guide.mjs'

export function formatCommand(value, host) {
  return host === 'cursor' ? value.replace(/^\/pstack:/, '/') : value
}

// Short task descriptions often use different words from the upstream tags.
const topics = [
  [/^(?:探索|探索代码|代码探索|阅读代码|代码阅读|看懂代码|代码理解|explore|read code)$/, ['how', 'why']],
  [/^(?:编写代码|写代码|编码实现|开发功能|write code|coding)$/, ['poteto-mode', 'architect', 'tdd']],
  [/^(?:调试(?:失败问题|失败的测试)?|测试失败|定位根因|排查错误|故障排查|debug(?: failing tests)?|failing tests)$/, ['principle-fix-root-causes', 'why', 'tdd']],
  [/^(?:审查|评审|审查代码|代码审查|代码评审|变更评审|code review)$/, ['interrogate']]
]

export function searchCommands(commands, query) {
  const text = query.normalize('NFKC').trim().toLowerCase().replace(/^pstack:/, '/pstack:')
  if (!text) return commands
  const slash = text.match(/^\/(?:pstack:)?([a-z0-9-]+)(?:\s|$)/)
  if (slash) {
    const exact = commands.find(command => command.id === slash[1])
    if (exact) return [exact]
  }
  const prefix = text.replace(/^\/(?:pstack:)?/, '')
  if (text.startsWith('/')) return commands.filter(command => command.id.startsWith(prefix))
  const preferred = topics.find(([pattern]) => pattern.test(text))?.[1] ?? []
  const priority = [text, ...preferred]
  const rank = id => priority.includes(id) ? priority.indexOf(id) : priority.length
  return commands.filter(command => preferred.includes(command.id) ||
    [command.id, titleOf(command.id), command.zh, command.en, ...command.tags].some(value => value.toLowerCase().includes(text))
  ).sort((a, b) => rank(a.id) - rank(b.id))
}
