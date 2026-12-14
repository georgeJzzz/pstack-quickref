<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { commands, playbooks as records } from '../../../data/index.js'
import { sourceUrl } from '../../../data/relations.mjs'
import { formatCommand } from '../../../data/command-format.mjs'
import { useSelection, reveal } from '../composables/useSelection.js'
import { sceneLink } from '../../../data/guide.mjs'
import HostGuide from './HostGuide.vue'

const host = ref('claude')
const { state, clearId, follow } = useSelection('playbooks', { query: '', group: '' }, records.map(row => row.id), id => {
  if (!matches.value.some(row => row.id === id)) clearFilters()
  reveal(id)
})
const search = ref(null)
const groups = [...new Set(records.map(row => row.group))]
const commandIds = new Set(commands.map(command => command.id))
const matches = computed(() => {
  const key = state.query.trim().toLowerCase()
  return records.filter(row => (!state.group || row.group === state.group) &&
    [row.id, row.group, row.title, row.when, row.output].some(value => value.toLowerCase().includes(key)))
})
const sections = computed(() => groups.map(name => ({ name, rows: matches.value.filter(row => row.group === name) })).filter(section => section.rows.length))
function clearFilters() {
  state.query = ''
  state.group = ''
}
function reset() {
  clearId()
  clearFilters()
  search.value?.focus()
}
</script>

<template>
  <main class="sheet quick directory">
    <header class="intro">
      <div>
        <h1>playbook 速查</h1>
        <p>按任务查找流程，在 <code>{{ formatCommand('/pstack:poteto-mode', host) }}</code> 后描述目标。</p>
      </div>
      <HostGuide v-model="host" />
    </header>

    <form class="filters panel soft" aria-label="查找流程" @submit.prevent @input="clearId">
      <div class="controls">
        <label>搜索流程
          <input ref="search" v-model="state.query" type="search" placeholder="流程名称、任务描述或英文标识">
        </label>
        <label>任务分组
          <select v-model="state.group">
            <option value="">全部分组</option>
            <option v-for="name in groups" :key="name">{{ name }}</option>
          </select>
        </label>
      </div>
      <details class="muted">
        <summary>技能列表说明</summary>
        <p>技能列表只列当前流程步骤直接使用的技能，含按条件执行的步骤。全局规则和继承流程请查阅原文。</p>
      </details>
    </form>

    <div class="row results">
      <span role="status">显示 <b>{{ matches.length }}</b> / {{ records.length }} 条流程</span>
      <button v-if="state.query || state.group" class="link" type="button" @click="reset">清除筛选</button>
    </div>
    <p v-if="!matches.length">没有匹配的流程。请更换关键词或分组。</p>
    <section v-for="section in sections" :key="section.name">
      <h2>{{ section.name }}</h2>
      <div class="grid">
        <article v-for="row in section.rows" :id="row.id" :key="row.id" class="panel"
          :aria-current="state.id === row.id ? 'location' : undefined" tabindex="-1">
          <div class="row apart">
            <a class="identifier vp-raw" :href="'#' + row.id" @click="follow($event, row.id)">{{ row.id }}</a>
            <nav class="sources" :aria-label="row.id + ' 原文'">
              <a :href="sourceUrl('zh', row.id, true)" target="_blank" rel="noopener noreferrer" :aria-label="row.id + ' 中文原文（新标签页）'">中 ↗</a>
              <a :href="sourceUrl('en', row.id, true)" target="_blank" rel="noopener noreferrer" :aria-label="row.id + ' 英文原文（新标签页）'">英 ↗</a>
            </nav>
          </div>
          <h3>{{ row.title }}</h3>
          <p><strong>何时用</strong>{{ row.when }}</p>
          <p><strong>交付结果</strong>{{ row.output }}</p>
          <p v-if="row.hostNote" class="muted">{{ row.hostNote }}</p>
          <a class="try" :href="withBase(sceneLink(row.id))">查看步骤与试算 →</a>
          <details v-if="row.skills.length" class="skills">
            <summary>关联技能 {{ row.skills.length }} 项<span class="peek"> · {{ row.skills.slice(0, 3).join(' · ') }}{{ row.skills.length > 3 ? ' …' : '' }}</span></summary>
            <div class="row links">
              <template v-for="skill in row.skills" :key="skill">
                <a v-if="commandIds.has(skill)" class="link mono" :href="withBase('/#' + skill)">{{ skill }}</a>
                <span v-else class="muted">{{ skill }}（表外）</span>
              </template>
            </div>
            <p v-if="row.skillNote" class="muted">{{ row.skillNote }}</p>
          </details>
          <div v-else class="skills muted">未列出直接使用的技能</div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.filters.panel { padding: 15px 20px; }
.controls { display: grid; grid-template-columns: 2fr 1fr; gap: 14px; }
.filters details { margin-top: 10px; }
.filters summary { width: fit-content; }
.results { font-size: 14px; color: var(--muted); margin: 16px 0; }
section + section { margin-top: 28px; }
h2 { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
h2::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(278px, 100%), 1fr)); gap: 16px; }
.grid:has(.skills[open]) { align-items: start; }
article.panel { display: flex; flex-direction: column; gap: 10px; font-size: 14px; padding: 18px; }
article[aria-current] { border-color: var(--accent); }
.identifier { font: 650 14px/1.5 var(--vp-font-family-mono); }
.sources { margin-left: auto; }
article h3 { font-size: 18px; }
strong { color: var(--muted); margin-right: 8px; }
.try { margin-top: auto; align-self: flex-start; }
.skills { border-top: 1px solid var(--line); padding-top: 10px; font-size: 13px; color: var(--muted); }
.skills summary { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; list-style-position: inside; }
.peek { font-family: var(--vp-font-family-mono); }
.skills[open] .peek { display: none; }
.links { margin-top: 10px; }
.links .link { max-width: 100%; padding: 4px 8px; }
.skills p { margin-top: 10px; }
@media (max-width: 900px) {
  .filters.panel { padding: 12px; }
  .controls { gap: 8px; }
}
@media (max-width: 650px) {
  .controls { grid-template-columns: minmax(0, 1fr); }
  article.panel { padding: 12px 16px; gap: 6px; }
  .sources a, .identifier, .try { display: inline-flex; align-items: center; min-height: 44px; }
  .skills { padding-top: 0; }
  .skills summary { min-height: 44px; line-height: 44px; }
}
</style>
