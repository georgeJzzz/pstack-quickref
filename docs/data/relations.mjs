import baseline from './baseline.json' with { type: 'json' }

export const upstream = `https://github.com/cursor/plugins/blob/${baseline.upstream}/pstack`
const skills = `${upstream}/skills`
const translated = `https://github.com/georgeJzzz/pstack-zh/blob/${baseline.translation}/pstack/skills`

export function sourceUrl(language, id, playbook = false) {
  const root = language === 'zh' ? translated : skills
  return playbook ? `${root}/poteto-mode/playbooks/${id}.md` : `${root}/${id}/SKILL.md`
}

export function stepSource(id, line) {
  return `${sourceUrl('en', id)}#L${line}`
}

export function workflowSources(commands, playbooks) {
  const sources = new Map()
  for (const command of commands) {
    for (const { id, line } of command.calls) {
      if (!sources.has(id)) sources.set(id, stepSource(command.id, line))
    }
  }
  for (const playbook of playbooks) {
    for (const id of playbook.skills) {
      if (!sources.has(id)) sources.set(id, sourceUrl('en', playbook.id, true))
    }
  }
  return sources
}
