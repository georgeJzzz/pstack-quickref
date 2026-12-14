<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import principles from '../../../data/principles.json'
import { bookById, booksUsing, correction, commandById, groups, sceneLink } from '../../../data/guide.mjs'
import { sourceUrl } from '../../../data/relations.mjs'
import { formatCommand } from '../../../data/command-format.mjs'
import { reveal, useSelection } from '../composables/useSelection.js'
import CopyButton from './CopyButton.vue'
import HostGuide from './HostGuide.vue'

const ids = Object.keys(principles)
const host = ref('claude')
const { state, clearId } = useSelection('principles', { group: '' }, ids, id => {
  if (state.group && state.group !== principles[id].group) state.group = ''
  reveal(id)
})
const filter = group => ids.filter(id => !group || principles[id].group === group)
const matches = computed(() => filter(state.group))
function choose(group) {
  clearId()
  state.group = group
}
</script>
<template>
  <main class="sheet quick">
    <header class="intro">
      <div><h1>principle 速查</h1><p>发现代理偏离目标时，复制一句话发回当前对话。<a :href="sourceUrl('en', 'poteto-mode') + '#principles'">查看触发规则 ↗</a></p></div>
      <HostGuide v-model="host" />
    </header>
    <div class="row tabs" role="group" aria-label="原则分类">
      <button class="pill" :aria-pressed="!state.group" @click="choose('')">全部原则 {{ ids.length }}</button>
      <button v-for="(name, group) in groups" :key="group" class="pill" :aria-pressed="state.group === group" @click="choose(group)">{{ name }} {{ filter(group).length }}</button>
    </div>
    <div class="grid">
      <article v-for="id in matches" :id="id" :key="id" tabindex="-1" class="panel" :class="{ active: state.id === id }">
        <div class="row apart"><span class="badge">{{ groups[principles[id].group] }} · {{ principles[id].group }}</span>
          <div class="sources"><a :href="sourceUrl('zh',id)">中 ↗</a><a :href="sourceUrl('en',id)">英 ↗</a></div>
        </div>
        <h2>{{ principles[id].title }}</h2>
        <a class="mono" :href="withBase('/#' + id)">{{ formatCommand('/pstack:' + id, host) }}</a>
        <p><strong>何时用</strong>{{ principles[id].when }}</p>
        <p>{{ commandById[id].zh }}</p>
        <p><strong>常见偏差</strong>{{ principles[id].pitfall }}</p>
        <div class="row scenes">
          <template v-if="booksUsing(id).length">
            <small>流程引用</small><a v-for="row in booksUsing(id)" :key="row.id" :href="withBase(sceneLink(row.id))">{{ row.title }}</a>
          </template>
          <template v-else><small>建议场景</small><a :href="withBase(sceneLink(principles[id].scenario))">{{ bookById[principles[id].scenario].title }}</a></template>
        </div>
        <div class="prompt"><p>{{ correction(id) }}</p><CopyButton :text="correction(id)" label="复制纠偏" :name="'复制纠偏 · ' + principles[id].title" /></div>
      </article>
    </div>
  </main>
</template>
<style scoped>
.tabs { margin-bottom: 22px; }
.grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(278px,100%),1fr)); gap:16px; }
article.panel { display:flex; flex-direction:column; gap:10px; font-size:14px; padding:18px; }
article.active, article:target { border-color:var(--accent); }
article h2 { font-size:18px; margin-top:4px; }
article .mono { font-size:12px; margin-top:-6px; }
strong { color:var(--muted); margin-right:8px; }
.scenes { font-size:13px; margin: 4px 0 6px; }
.prompt { margin-top:auto; border-left:3px solid var(--accent); }
</style>
