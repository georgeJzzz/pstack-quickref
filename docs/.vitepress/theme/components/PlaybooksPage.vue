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
const { state, clearId } = useSelection('playbooks', { query: '', group: '' }, records.map(row => row.id), id => {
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
  <div class="directory"><main class="sheet">
    <header class="intro">
      <h1>Playbook 流程目录</h1>
      <p>在 <code>{{ formatCommand('/pstack:poteto-mode', host) }}</code> 后描述目标。技能列表只列当前流程步骤直接使用的技能，含按条件执行的步骤。全局规则和继承流程请查阅原文。</p>
      <HostGuide v-model="host" />
    </header>
    <form @submit.prevent @input="clearId"><label>搜索流程<input ref="search" v-model="state.query" type="search" placeholder="流程名称、任务描述或英文标识"></label><label>任务分组<select v-model="state.group"><option value="">全部分组</option><option v-for="name in groups" :key="name">{{ name }}</option></select></label></form>
    <div class="bar"><small role="status">显示 {{ matches.length }} / {{ records.length }} 条流程</small><button v-if="state.query || state.group" type="button" @click="reset">清除筛选</button></div>
    <p v-if="!matches.length">没有匹配的流程。请更换关键词或分组。</p>
    <section v-for="section in sections" :key="section.name"><h2>{{ section.name }}</h2><div class="grid">
      <article v-for="row in section.rows" :id="row.id" :key="row.id" tabindex="-1">
        <div class="top">
          <h3><a :href="`#${row.id}`">{{ row.id }}</a></h3>
          <nav class="languages" :aria-label="`${row.id} 原文`">
            <a :href="sourceUrl('zh', row.id, true)" target="_blank" rel="noopener noreferrer" :aria-label="`${row.id} 中文原文（新标签页）`">zh-cn</a>
            <a :href="sourceUrl('en', row.id, true)" target="_blank" rel="noopener noreferrer" :aria-label="`${row.id} 英文原文（新标签页）`">en</a>
          </nav>
        </div>
        <span class="subtitle">{{ row.title }}</span><p>{{ row.when }}</p><p class="result"><span>交付结果</span>{{ row.output }}</p>
        <a class="try" :href="withBase(sceneLink(row.id))">查看步骤与试算 →</a>
        <p v-if="row.hostNote" class="external">{{ row.hostNote }}</p>
        <details v-if="row.skills.length" class="skills"><summary>使用的其他 skill <span class="total">{{ row.skills.length }} 项</span><span class="peek"> · {{ row.skills.slice(0, 3).join(' · ') }}{{ row.skills.length > 3 ? ' …' : '' }}</span></summary>
          <div class="links"><template v-for="skill in row.skills" :key="skill"><a v-if="commandIds.has(skill)" :href="withBase(`/#${skill}`)" >{{ skill }}</a><span v-else class="external">{{ skill }}（表外）</span></template></div>
          <p v-if="row.skillNote" class="legend">{{ row.skillNote }}</p>
        </details><div v-else class="none">未列出直接使用的技能</div>
      </article>
    </div></section>
  </main></div>
</template>

<style scoped>
.try { display:block; margin-bottom:12px; font-size:14px; }
.directory { background: var(--vp-c-bg-soft); color: var(--vp-c-text-1); }
code, .peek, .languages { font-family: var(--vp-font-family-mono); }
form { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
label { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; }
label:first-child, input { flex: 1; }
input, select { min-width: 0; height: 42px; padding: 0 10px; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 7px; font: inherit; color: inherit; }
select { appearance: auto; }
.bar { display: flex; align-items: center; justify-content: space-between; min-height: 34px; color: var(--vp-c-text-2); }
.bar button { cursor: pointer; }
.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
h2 { display: flex; align-items: center; gap: 14px; margin: 24px 0 10px; font-size: 18px; font-weight: 600; }
h2::after { content: ''; flex: 1; border-top: 1px solid var(--vp-c-divider); }
article { display: flex; flex-direction: column; min-width: 0; padding: 18px 20px 10px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg); scroll-margin-top: calc(var(--vp-nav-height, 64px) + 20px); }
article:target, :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
h3 { font: 650 clamp(17px, 2.4vw, 22px)/1.4 var(--vp-font-family-mono); overflow-wrap: anywhere; }
a, button { color: var(--vp-c-brand-1); text-underline-offset: 3px; }
h3 a { color: inherit; text-decoration: none; }
a:hover, button:hover { text-decoration: underline; }
.languages { display: flex; margin-left: auto; gap: 6px; align-items: center; font-size: 13px; }
.languages a { padding: 3px; }
.subtitle { margin: 1px 0 15px; font-size: 14px; }
article > p { line-height: 1.7; }
.result { display: flex; gap: 10px; margin: 10px 0 16px; align-items: baseline; font-size: 14px; }
.result span { flex: none; font-size: 12px; }
.skills, .none { margin-top: auto; border-top: 1px solid var(--vp-c-divider); padding-top: 4px; }
.skills summary { cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; list-style-position: inside; font-size: 13px; padding: 7px 0; }
.subtitle, .result span, .total, .peek, .none, .external { color: var(--vp-c-text-2); }
.peek, .none, .external { font-size: 13px; }
.skills[open] .peek { display: none; }
.links { display: flex; gap: 6px; flex-wrap: wrap; padding: 4px 0 6px; }
.links a { background: var(--vp-c-brand-soft); border-radius: 5px; padding: 3px 7px; font: 13px/1.5 var(--vp-font-family-mono); overflow-wrap: anywhere; max-width: 100%; }
@media (max-width: 1000px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 650px) {
  .grid { grid-template-columns: minmax(0, 1fr); }
  form { display: grid; gap: 8px; }
  label { min-width: 0; }
  select { flex: 1; }
  .languages a { display: inline-flex; align-items: center; min-height: 44px; }
  .skills summary { min-height: 44px; line-height: 30px; }
  .top { align-items: center; }
  .subtitle { margin-bottom: 8px; }
}
</style>
