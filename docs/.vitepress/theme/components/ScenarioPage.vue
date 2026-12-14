<script setup>
import { ref, computed } from 'vue'
import { withBase } from 'vitepress'
import { playbooks } from '../../../data/index.js'
import { bookById, commandById, skillLink, titleOf } from '../../../data/guide.mjs'
import scenarios from '../../../data/scenarios.json'
import principles from '../../../data/principles.json'
import { rankPlaybooks, taskLimits } from '../../../data/match.mjs'
import { sourceUrl } from '../../../data/relations.mjs'
import { formatCommand } from '../../../data/command-format.mjs'
import { useSelection } from '../composables/useSelection.js'
import CopyButton from './CopyButton.vue'
import HostGuide from './HostGuide.vue'

const presets = {
  'bug-fix': '滚动漂移', 'perf-issue': '大列表卡顿', 'runtime-forensics': '进程取证', 'autonomous-run': '通宵开发',
  babysit: 'PR 巡检', 'visual-parity': '像素对齐', eval: '技能盲测', 'worktree-cleanup': '清理工作树'
}
const host = ref('claude')
const input = ref(null)
const { state, select, clearId } = useSelection('scenes', { query: '' }, Object.keys(scenarios))
const candidates = computed(() => rankPlaybooks(state.query))
const top = computed(() => candidates.value[0])
const close = computed(() => candidates.value.filter(item => item.score >= top.value.score - 1))
const book = computed(() => state.id ? bookById[state.id] : top.value?.row)
const scene = computed(() => scenarios[book.value?.id])
const conflict = computed(() => state.id && taskLimits(state.query).conflict(state.id))
const prompt = computed(() => {
  const query = state.query.trim().replace(/^\/(?:pstack:)?poteto-mode\s*/i, '')
  const task = query && query !== book.value.id && query !== book.value.title ? query : scene.value.sample
  return formatCommand('/pstack:poteto-mode ' + task + '\n' + scene.value.check, host.value)
})
const suggestions = computed(() => Object.keys(principles).filter(id =>
  principles[id].scenario === book.value.id && !book.value.skills.includes(id)))
function sample(id) {
  clearId()
  state.query = scenarios[id].sample
}
function reset() {
  clearId()
  state.query = ''
  input.value?.focus()
}
function choose(id) {
  if (id) select(id)
  else clearId()
}
</script>

<template>
  <main class="sheet quick">
    <header class="intro"><div><h1>场景试算</h1><p>用中文或英文描述任务，在 {{ playbooks.length }} 个 Playbook 中选一条。仅在本地匹配，不会执行任务。</p></div><HostGuide v-model="host" /></header>
    <section class="panel soft">
      <div class="search">
        <label>你想做什么？
          <input ref="input" v-model="state.query" type="search" placeholder="例如，页面每隔 750ms 自动滚动，帮我复现并修复" @input="clearId" />
        </label>
        <label>手动选择流程
          <select :value="state.id" @change="choose($event.target.value)">
            <option value="">根据输入推荐</option>
            <option v-for="item in playbooks" :key="item.id" :value="item.id">{{ item.title }} · {{ item.id }}</option>
          </select>
        </label>
        <button class="copy" @click="reset">重置</button>
      </div>
      <div class="row examples">
        <span class="muted">快速试算</span>
        <button v-for="(title, id) in presets" :key="id" class="pill" :aria-pressed="state.query === scenarios[id].sample" @click="sample(id)">{{ title }}</button>
      </div>
    </section>
    <div role="status" class="status">
      <template v-if="conflict">{{ conflict }}，与「{{ book.title }}」冲突。请改选流程或修改描述后再复制提示词。</template>
      <template v-else-if="state.id">已选择「{{ book.title }}」。{{ state.query ? '保留了你的描述，请核对验收条件。' : '下方展示这个流程的示例。' }}</template>
      <template v-else-if="book">{{ top.reason }} · {{ book.when }}。{{ close.length > 1 ? '可能有多种意图，点击下方候选比较适用条件。' : '推荐仅供选型，实际流程由代理判断。' }}</template>
      <template v-else-if="state.query.trim()">线索不足。请补充具体动作、异常现象或完成条件，也可以手动选一条流程。</template>
      <template v-else>从上方示例开始，或按任务类型挑选流程。</template>
    </div>
    <div v-if="close.length > 1" class="row options">
      <button v-for="{ row } in close.slice(0, 4)" :key="row.id" class="pill" :aria-pressed="book?.id === row.id" @click="choose(row.id)">{{ row.title }} · {{ row.when }}</button>
    </div>
    <article v-if="book" class="columns panel">
      <section>
        <div class="row"><span class="badge">{{ state.id ? '当前流程' : '推荐流程' }}</span><span class="mono">{{ book.id }}</span>
          <div class="sources"><a v-for="lang in ['zh','en']" :key="lang" :href="sourceUrl(lang, book.id, true)">{{ lang === 'zh' ? '中文源' : '英文源' }} ↗</a></div>
        </div>
        <h2>{{ book.title }}</h2><p>{{ book.when }}</p>
        <h3 class="section-title">流程步骤摘要</h3>
        <ol><li v-for="step in scene.steps" :key="step">{{ step }}</li></ol>
        <div class="outcome"><strong>交付 · {{ book.output }}</strong><p>{{ scene.check }}</p></div>
        <p v-if="book.hostNote" class="muted">{{ book.hostNote }}</p>
      </section>
      <section>
        <div v-if="!conflict" class="prompt">
          <div class="row apart"><strong>可直接发送的提示词</strong><span class="badge">{{ host === 'cursor' ? 'Cursor' : 'Claude Code' }}</span></div>
          <code>{{ prompt }}</code><CopyButton :text="prompt" label="复制提示词" />
        </div>
        <template v-if="book.skills.length">
          <h3 class="section-title">流程使用的技能与原则 · 含条件步骤</h3>
          <div class="row">
            <template v-for="id in book.skills" :key="id">
              <a v-if="commandById[id]" class="link" :href="withBase(skillLink(id))" :title="titleOf(id)">{{ formatCommand('/pstack:' + id, host) }}</a>
              <span v-else class="muted">{{ id }}（表外）</span>
            </template>
          </div>
          <p class="muted">{{ book.skillNote }}</p>
        </template>
        <h3 class="section-title">选用建议 · 可对照的流程与原则</h3>
        <div class="row">
          <button v-for="id in scene.related" :key="id" class="link" @click="select(id)">{{ bookById[id].title }} →</button>
          <a v-for="id in suggestions" :key="id" class="link" :href="withBase(skillLink(id))" :title="titleOf(id)">{{ formatCommand('/pstack:' + id, host) }}</a>
        </div>
      </section>
    </article>
    <section v-else class="catalog">
      <button v-for="row in playbooks" :key="row.id" class="panel" @click="select(row.id)">
        <span class="eyebrow">{{ row.id }}</span><h3>{{ row.title }}</h3><span class="muted">{{ row.when }}</span>
      </button>
    </section>
  </main>
</template>

<style scoped>
.search { display:grid; grid-template-columns: minmax(0, 1fr) minmax(220px, 30%) auto; align-items:end; gap:12px; }
.search button { height:44px; }
.examples { margin-top:16px; }
.status, .options { margin:16px 0; font-size:14px; color:var(--muted); }
.options button { text-align: left; }
h2 { margin: 12px 0 5px; }
ol { list-style: decimal; padding-left: 1.4em; }
li { padding: 4px 0 4px 5px; }
li::marker { color: var(--accent); font-weight: 600; }
.outcome { padding: 15px; margin: 14px 0; border-radius:10px; background:var(--wash); }
.outcome strong { color: var(--accent); }
article .muted { margin-top:8px; }
.catalog { display:grid; grid-template-columns: repeat(auto-fit,minmax(min(245px,100%),1fr)); gap:12px; }
.catalog button { display:flex; flex-direction:column; text-align:left; gap:4px; }
.catalog button:hover { border-color: var(--accent); }
@media(max-width:700px) {
  .search { grid-template-columns: minmax(0,1fr) auto; }
  .search label:first-child { grid-column: 1/-1; }
}
</style>
