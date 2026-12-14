import { titleOf } from './guide.mjs'

export function formatCommand(value, host) {
  return host === 'cursor' ? value.replace(/^\/pstack:/, '/') : value
}

export function searchCommands(commands, query) {
  const text = query.trim().toLowerCase().replace(/^pstack:/, '/pstack:')
  if (!text) return commands
  const slash = text.match(/^\/(?:pstack:)?([a-z0-9-]+)(?:\s|$)/)
  if (slash) {
    const exact = commands.find(command => command.id === slash[1])
    if (exact) return [exact]
  }
  const prefix = text.replace(/^\/(?:pstack:)?/, '')
  if (text.startsWith('/')) return commands.filter(command => command.id.startsWith(prefix))
  return commands.filter(command =>
    [command.id, titleOf(command.id), command.zh, command.en, ...command.tags].some(value => value.toLowerCase().includes(text))
  ).sort((a, b) => Number(b.id === text) - Number(a.id === text))
}
