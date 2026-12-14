<script setup>
import { withBase } from 'vitepress'
import { computed, ref, watch } from 'vue'
import { commands, playbooks } from '../../../data/index.js'
import { sourceUrl, stepSource, workflowSources } from '../../../data/relations.mjs'
import { formatCommand, searchCommands } from '../../../data/command-format.mjs'
import HostGuide from './HostGuide.vue'
import { useHashReveal } from '../composables/useHashReveal.js'

const host = ref('claude')
const nameOf = id => formatCommand(`/pstack:${id}`, host.value)
const query = ref('')
const kind = ref('')
const invocation = ref('')
const selectedTags = ref([])
const tags = [...new Set(commands.flatMap(command => command.tags))]
const ids = new Set(commands.map(command => command.id))
const workflowTargets = workflowSources(commands, playbooks)
const invocationLabels = { auto: '自动', workflow: '流程调用', manual: '仅手动' }
function modes(command) {
  const result = []
  if (command.autoTrigger) result.push('auto')
  if (workflowTargets.has(command.id)) result.push('workflow')
  return result.length ? result : ['manual']
}

const kinds = { tool: '工作流与工具', principle: '原则命令' }
const matches = computed(() => searchCommands(commands, query.value).filter(command =>
  (!kind.value || command.kind === kind.value) &&
  (!invocation.value || modes(command).includes(invocation.value)) &&
  selectedTags.value.every(tag => command.tags.includes(tag))
))

function reset() {
  query.value = ''
  kind.value = ''
  invocation.value = ''
  selectedTags.value = []
}

const { follow } = useHashReveal({
  ids,
  isVisible: id => matches.value.some(command => command.id === id),
  reset
})

const feedback = ref({ id: '', text: '' })
watch(host, () => { feedback.value = { id: '', text: '' } })
async function copyExample(command) {
  try {
    await navigator.clipboard.writeText(formatCommand(command.example, host.value))
    feedback.value = { id: command.id, text: '已复制' }
  } catch {
    feedback.value = { id: command.id, text: '请选中示例并复制' }
  }
}
</script>

<template>
  <main class="sheet vp-raw">
    <header class="intro">
      <h1>pstack 命令速查</h1>
      <p>Claude Code 使用 <code>/pstack:teach</code>，Cursor 使用 <code>/teach</code>。选择环境可切换命令和复制示例。</p>
      <HostGuide v-model="host" />
    </header>

    <section class="filters" aria-label="查找命令">
      <div class="controls">
        <label>搜索命令或用途
          <input v-model="query" type="search" placeholder="中英文用途、命令或完整示例" />
        </label>
        <label>命令类型
          <select v-model="kind"><option value="">全部类型</option><option v-for="(label, key) in kinds" :key="key" :value="key">{{ label }}</option></select>
        </label>
        <label>调用方式
          <select v-model="invocation"><option value="">全部调用方式</option><option v-for="(label, key) in invocationLabels" :key="key" :value="key">{{ label }}</option></select>
        </label>
      </div>
      <p class="legend">所有命令都可手动输入。「自动」表示可通过描述任务触发。「流程调用」表示某个技能或 Playbook 的步骤会直接或按条件使用它，点击可查看一处依据。只供参考或后续选用的关系不计入调用。</p>
      <details class="tag-filter">
        <summary>开发流程标签<span v-if="selectedTags.length"> · 已选 {{ selectedTags.length }}</span></summary>
        <fieldset>
          <legend>同时匹配所有选中标签</legend>
          <div class="chips">
            <label v-for="tag in tags" :key="tag" class="chip"><input v-model="selectedTags" type="checkbox" :value="tag" />{{ tag }}</label>
          </div>
        </fieldset>
      </details>
    </section>

    <div class="results">
      <span role="status">显示 <b>{{ matches.length }}</b> / {{ commands.length }} 条命令</span>
      <button v-if="query || kind || invocation || selectedTags.length" type="button" @click="reset">清除筛选</button>
    </div>
    <p v-if="!matches.length" class="empty">没有匹配的命令。请更换关键词或减少标签。</p>
    <article v-for="command in matches" :key="command.id" class="entry" :aria-labelledby="command.id">
      <div class="entry-title">
        <span class="kind" :class="command.kind">{{ kinds[command.kind] }}</span>
        <h2 :id="command.id" tabindex="-1"><a :href="`#${command.id}`" @click="follow($event, command.id)">{{ nameOf(command.id) }}</a></h2>
        <template v-for="mode in modes(command)" :key="mode">
          <a v-if="mode === 'workflow'" class="mode" :class="mode" :href="workflowTargets.get(command.id)" title="查看上游调用依据">{{ invocationLabels[mode] }}</a>
          <span v-else class="mode" :class="mode" :title="mode === 'auto' ? '描述相应任务即可触发' : '本表未收录自动触发或流程调用，手动输入使用'">{{ invocationLabels[mode] }}</span>
        </template>
      </div>
      <a v-if="command.id === 'poteto-mode'" :href="withBase('/playbooks.html')">查看 Playbook 流程目录</a>
      <p class="zh">{{ command.zh }}<a class="src" :href="sourceUrl('zh', command.id)" title="中文来源">中文源</a></p>
      <p lang="en" class="en">{{ command.en }}<a class="src" :href="sourceUrl('en', command.id)" title="English source">英文源</a></p>
      <p v-if="command.hostNote" class="legend">{{ command.hostNote }}</p>
      <div class="topics"><span v-for="tag in command.tags" :key="tag" class="tag">{{ tag }}</span></div>
      <div class="example">
        <code>{{ formatCommand(command.example, host) }}</code>
        <button type="button" :aria-label="`复制 ${command.id} 完整示例`" @click="copyExample(command)">复制示例</button>
        <span v-if="feedback.id === command.id" role="status">{{ feedback.text }}</span>
      </div>
      <details v-if="command.calls.length || command.externalSkills?.length" class="references">
        <summary>使用的其他 skill <span>{{ command.calls.length + (command.externalSkills?.length || 0) }} 项</span><span v-if="command.calls.length" class="peek"> · {{ command.calls.slice(0, 3).map(call => call.id).join(' · ') }}{{ command.calls.length > 3 ? ' …' : '' }}</span></summary>
        <ul class="relations">
          <li v-for="link in command.calls" :key="link.id"><a :href="`#${link.id}`" @click="follow($event, link.id)">{{ nameOf(link.id) }}</a> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
          <li v-for="link in command.externalSkills" :key="link.id"><strong>{{ link.id }}（表外技能）</strong> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
        </ul>
      </details>
      <p v-else class="legend">未列出直接使用的其他 skill。</p>
      <details v-if="command.related?.length" class="references">
        <summary>参考与后续建议 <span>{{ command.related.length }} 项</span></summary>
        <ul class="relations">
          <li v-for="link in command.related" :key="link.id"><a :href="`#${link.id}`" @click="follow($event, link.id)">{{ nameOf(link.id) }}</a> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
        </ul>
      </details>
    </article>
  </main>
</template>

<style scoped>
.sheet { color: var(--vp-c-text-1); overflow-wrap: anywhere; }
.filters { padding: clamp(16px, 3vw, 24px); background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-divider); border-radius: 14px; }
.controls { display: grid; grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr)); gap: 12px; }
.controls label, legend { font-size: 13px; font-weight: 600; }
.controls input, select { display: block; width: 100%; min-width: 0; height: 42px; margin-top: 4px; padding: 0 10px; border: 1px solid var(--vp-c-divider); border-radius: 7px; background: var(--vp-c-bg); color: inherit; font: inherit; }
select { appearance: auto; }
fieldset { min-width: 0; padding: 0; margin: 10px 0 0; border: 0; }
summary { cursor: pointer; font-size: 13px; font-weight: 600; }
summary span, legend { color: var(--vp-c-text-2); font-weight: 400; }
.references, .tag-filter { margin-top: 14px; }
.references summary span { margin-left: 6px; }
.peek { font-family: var(--vp-font-family-mono); }
.references[open] .peek { display: none; }
.chips, .entry-title, .example, .results { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.chips { margin-top: 8px; }
.chip { display: inline-flex; gap: 5px; align-items: center; cursor: pointer; border: 1px solid var(--vp-c-divider); border-radius: 100px; padding: 3px 10px; font-size: 13px; background: var(--vp-c-bg); }
.chip input { appearance: auto; accent-color: var(--vp-c-brand-1); }
.results { justify-content: space-between; margin: 22px 0 10px; font-size: 14px; color: var(--vp-c-text-2); }
.results b { color: var(--vp-c-text-1); }
button, a { color: var(--vp-c-brand-1); }
a:hover, button:hover { text-decoration: underline; }
.sheet :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.empty { padding: 32px 0; }
.entry { padding: 24px 0; border-top: 1px solid var(--vp-c-divider); }
.entry-title { gap: 6px 12px; }
h2 { min-width: 0; font: 650 clamp(17px, 2.4vw, 22px)/1.4 var(--vp-font-family-mono); scroll-margin-top: calc(var(--vp-nav-height, 64px) + 20px); }
h2:target { border-radius: 3px; background: var(--vp-c-brand-soft); }
.mode { padding: 1px 9px; border-radius: 5px; font-size: 12px; font-weight: 600; }
a.mode { text-decoration: none; }
.src { margin-left: 7px; font-size: 12px; color: var(--vp-c-text-2); text-decoration: none; white-space: nowrap; border-bottom: 1px dotted var(--vp-c-divider); }
.src:hover { color: var(--vp-c-brand-1); border-bottom-color: currentColor; }
.mode.auto { color: var(--vp-c-green-1); background: var(--vp-c-green-soft); }
.mode.workflow { color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
.mode.manual { color: var(--vp-c-text-2); background: var(--vp-c-default-soft); }
.topics { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 10px; color: var(--vp-c-text-2); }
.kind { flex: none; border-inline-start: 3px solid currentColor; border-radius: 3px; padding: 2px 7px; font-size: 12px; font-weight: 600; line-height: 1.5; }
.kind.tool { color: var(--vp-c-purple-1); background: var(--vp-c-purple-soft); }
.kind.principle { color: var(--vp-c-yellow-1); background: var(--vp-c-yellow-soft); }
.tag { padding: 0 8px; border: 1px solid var(--vp-c-divider); border-radius: 100px; font-size: 12px; }
.legend { margin-top: 10px; color: var(--vp-c-text-2); font-size: 13px; }
.chip:has(input:checked) { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
.zh { margin-top: 12px; line-height: 1.7; }
.en { margin-top: 4px; font-size: 14px; line-height: 1.6; color: var(--vp-c-text-2); }
.example { margin: 14px 0; padding: 10px 13px; background: var(--vp-c-bg-soft); border-radius: 7px; font-size: 13px; }
.example code { flex: 1 1 280px; min-width: 0; white-space: pre-wrap; font-family: var(--vp-font-family-mono); }
.example button { font-weight: 600; }
.relations { font-size: 13px; color: var(--vp-c-text-2); }
.relations a { text-decoration: underline; text-underline-offset: 3px; }
.relations { margin-top: 12px; padding-left: 12px; border-left: 2px solid var(--vp-c-divider); }
.relations li span { display: block; }
.relations li + li { margin-top: 3px; }
@media (max-width: 620px) {
  .controls { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .controls label:first-child { grid-column: 1 / -1; }
  .chip { min-height: 32px; }
}
</style>
