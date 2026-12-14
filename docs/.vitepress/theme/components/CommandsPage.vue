<script setup>
import { withBase } from 'vitepress'
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { commands, playbooks } from '../../../data/index.js'
import { titleOf } from '../../../data/guide.mjs'
import { workflowSources } from '../../../data/relations.mjs'
import { formatCommand, searchCommands } from '../../../data/command-format.mjs'
import { reveal, useSelection } from '../composables/useSelection.js'
import HostGuide from './HostGuide.vue'
import CommandDetail from './CommandDetail.vue'
import CopyButton from './CopyButton.vue'

const host = ref('claude')
const desktop = ref(false)
const ready = ref(false)
const pane = ref(null)
const nameOf = id => formatCommand('/pstack:' + id, host.value)
const filters = { query: '', kind: '', invocation: '', selectedTags: [] }
const { state, select, clearId, follow } = useSelection('commands', { ...filters, list: false }, commands.map(item => item.id), id => {
  if (!matches.value.some(item => item.id === id)) Object.assign(state, filters)
  reveal(id)
})
let media
function resize() { desktop.value = media.matches }
onMounted(() => {
  media = matchMedia('(min-width: 901px)')
  resize()
  media.addEventListener('change', resize)
  ready.value = true
})
onUnmounted(() => media.removeEventListener('change', resize))
const tags = [...new Set(commands.flatMap(command => command.tags))]
const workflowTargets = workflowSources(commands, playbooks)
const invocationLabels = { auto: '自动', workflow: '流程调用', manual: '仅手动' }
function modes(command) {
  const result = []
  if (command.autoTrigger) result.push('auto')
  if (workflowTargets.has(command.id)) result.push('workflow')
  return result.length ? result : ['manual']
}

const kinds = { tool: '工作流与工具', principle: '原则命令' }

const priority = ['poteto-mode', 'poteto-help', 'sharpen', 'reframe', 'setup-pstack', 'figure-it-out']
const ordered = [...priority.map(id => commands.find(row => row.id === id)), ...commands.filter(row => !priority.includes(row.id))]
const matches = computed(() => searchCommands(state.list ? commands : ordered, state.query).filter(command =>
  (!state.kind || command.kind === state.kind) &&
  (!state.invocation || modes(command).includes(state.invocation)) &&
  state.selectedTags.every(tag => command.tags.includes(tag))
))
const current = computed(() => matches.value.find(c => c.id === state.id) || matches.value[0])
watch(current, () => { if (pane.value) pane.value.scrollTop = 0 })
function reset() {
  clearId()
  Object.assign(state, filters)
}
function pick(id) {
  if (!desktop.value && state.id === id) clearId()
  else select(id)
}
</script>

<template>
  <main class="sheet quick">
    <header class="intro">
      <div><h1>pstack 命令速查</h1><p>搜索中英文用途，按环境复制命令。还没选好技能？<a :href="withBase('/scenarios.html')">用任务描述试算 →</a></p></div>
      <HostGuide v-model="host" />
    </header>
    <section class="filters panel soft" @input="clearId" @change="clearId" aria-label="查找命令">
      <div class="controls">
        <label>搜索命令或用途
          <input v-model="state.query" type="search" placeholder="中英文用途、命令或完整示例" />
        </label>
        <label>命令类型
          <select v-model="state.kind"><option value="">全部类型</option><option v-for="(label, key) in kinds" :key="key" :value="key">{{ label }}</option></select>
        </label>
        <label>调用方式
          <select v-model="state.invocation"><option value="">全部调用方式</option><option v-for="(label, key) in invocationLabels" :key="key" :value="key">{{ label }}</option></select>
        </label>
      </div>
      <details><summary>如何判断调用方式？</summary><p class="muted">所有命令都可手动输入。「自动」表示可通过描述任务触发。「流程调用」表示某个技能或 Playbook 的步骤会直接或按条件使用它，点击可查看一处依据。只供参考或后续选用的关系不计入调用。</p></details>
      <details class="tag-filter">
        <summary>开发流程标签<span v-if="state.selectedTags.length"> · 已选 {{ state.selectedTags.length }}</span></summary>
        <fieldset>
          <legend>同时匹配所有选中标签</legend>
          <div class="chips">
            <label v-for="tag in tags" :key="tag" class="chip"><input v-model="state.selectedTags" type="checkbox" :value="tag" />{{ tag }}</label>
          </div>
        </fieldset>
      </details>
    </section>

    <div class="row apart results">
      <div class="row">
        <span role="status">显示 <b>{{ matches.length }}</b> / {{ commands.length }} 条命令</span>
        <button v-if="state.query || state.kind || state.invocation || state.selectedTags.length" class="link" @click="reset">清除筛选</button>
      </div>
      <div class="row"><button v-for="(label,i) in ['卡片','列表']" :key="label" class="pill" :aria-pressed="state.list === Boolean(i)" @click="state.list = Boolean(i)">{{ label }}</button></div>
    </div>
    <p v-if="!matches.length">没有匹配的命令。请更换关键词或减少标签。</p>
    <div v-else :class="{ columns: !state.list }">
      <div class="cards" :class="{ list: state.list }">
        <article v-for="command in matches" :key="command.id" class="entry panel" :aria-labelledby="command.id"
          :class="{ chosen: !state.list && (state.id === command.id || desktop && current.id === command.id) }">
          <div class="row apart">
            <h2 :id="command.id" tabindex="-1"><a class="vp-raw" :href="'#'+command.id" @click="follow($event, command.id)">{{ nameOf(command.id) }}</a></h2>
            <span class="badge">{{ command.kind === 'principle' ? '工程原则' : command.tags[0] }}</span>
          </div>
          <template v-if="!state.list && (desktop || state.id !== command.id)">
            <h3>{{ titleOf(command.id) }}</h3>
            <p class="blurb">{{ command.zh }}</p>
          </template>
          <div class="row apart actions">
            <CopyButton :text="nameOf(command.id)" label="复制命令" :name="'复制命令 ' + command.id" />
            <div class="row">
              <template v-for="mode in modes(command)" :key="mode">
                <a v-if="mode === 'workflow'" class="mode" :class="mode" :href="workflowTargets.get(command.id)" title="查看上游调用依据">{{ invocationLabels[mode] }}</a>
                <span v-else class="mode" :class="mode" :title="mode === 'auto' ? '描述相应任务即可触发' : '本表未收录自动触发或流程调用，手动输入使用'">{{ invocationLabels[mode] }}</span>
              </template>
            </div>
            <button v-if="!state.list" class="more" :aria-label="'查看详情 ' + command.id" :aria-expanded="desktop ? current.id === command.id : state.id === command.id" @click="pick(command.id)">
              {{ desktop && current.id === command.id ? '查看中' : !desktop && state.id === command.id ? '收起' : '详情 →' }}
            </button>
          </div>
          <CommandDetail v-if="!ready || state.list || (!desktop && state.id === command.id)" :command="command" :host="host" class="inline" inline />
        </article>
      </div>
      <aside v-if="!state.list && desktop" ref="pane" class="panel" tabindex="0" aria-label="当前技能详情">
        <CommandDetail :key="current.id" :command="current" :host="host" />
      </aside>
    </div>
  </main>
</template>
<style scoped>
.controls { display:grid; grid-template-columns: 2fr 1fr 1fr; gap:14px; }
.filters.panel { padding: 15px 20px; }
.filters details { display: inline-block; vertical-align: top; margin: 10px 18px 0 0; color: var(--muted); font-size: 13px; }
.filters details[open] { display:block; }
.chips { display:flex; gap:8px 14px; flex-wrap:wrap; }
fieldset { margin:10px 0; }
.chip { display: flex; align-items:center; gap:6px; cursor:pointer; }
.chip input { appearance:auto; accent-color:var(--accent); }
.results { font-size:14px; color:var(--muted); margin:16px 0; }
.cards { display:grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap:14px; }
.cards.list { grid-template-columns:minmax(0,1fr); }
.entry.panel { display:flex; flex-direction:column; position:relative; padding:16px; }
.entry.chosen { border-color:var(--accent); background:var(--wash); }
.entry:has(.more:hover) { border-color:var(--accent); }
.entry h2 { font: 650 15px/1.45 var(--vp-font-family-mono); }
.entry h3 { margin:10px 0 4px; }
.blurb { font-size:14px; color:var(--muted); margin-bottom:14px; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; overflow:hidden; }
.actions { margin-top:auto; padding-top:10px; border-top:1px solid var(--line); }
.list .actions { margin-top:10px; }
.more, .mode { font-size:12px; color:var(--muted); }
.more { color:var(--accent); font-size:13px; font-weight:550; }
.more::after { content:''; position:absolute; inset:0; border-radius:14px; }
.actions :deep(.copy), .mode, h2 a, .inline { position:relative; z-index:1; }
.mode.auto { color: var(--vp-c-green-1); }
.inline { padding-top:16px; }
.cards:not(.list) .entry:not(.chosen) .inline { display:none; }
aside.panel { position:sticky; top:calc(var(--vp-nav-height,64px) + 16px); max-height:calc(100dvh - var(--vp-nav-height,64px) - 34px); overflow:auto; border-top:3px solid var(--accent); }
@media(min-width:901px) and (max-width:1110px), (max-width:700px) {
  .cards { grid-template-columns:minmax(0,1fr); }
}
@media(max-width:900px) {
  .entry.chosen { grid-column:1/-1; background:var(--paper); }
  .entry.chosen .actions { margin-top:10px; }
  .entry { scroll-margin-top:76px; }
  .controls { grid-template-columns:1fr 1fr; gap:8px; }
  .controls label:first-child { grid-column:1/-1; }
  .filters.panel { padding:12px; }
}
</style>
