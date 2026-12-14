import commands from './commands.json' with { type: 'json' }
import playbooks from './playbooks.json' with { type: 'json' }
import tools from './tools.json' with { type: 'json' }
import principles from './principles.json' with { type: 'json' }

export const groups = { core: '核心思维', architecture: '系统架构', verification: '实证验证', delegation: '并发委派', meta: '元规则' }
export const commandById = Object.fromEntries(commands.map(row => [row.id, row]))
export const bookById = Object.fromEntries(playbooks.map(row => [row.id, row]))
export const titleOf = id => (tools[id] || principles[id])?.title || id
export const booksUsing = id => playbooks.filter(book => book.skills.includes(id))
export const correction = id => '请应用 ' + id.slice('principle-'.length) + ' 原则，' + principles[id].action
export const isPrinciple = id => Boolean(principles[id])
export const skillLink = id => (isPrinciple(id) ? '/principles.html#' : '/#') + id
export const sceneLink = id => '/scenarios.html#' + id
