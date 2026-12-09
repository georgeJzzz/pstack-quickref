<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { changelog } from '../../../data/index.js'
import { useHashReveal } from '../composables/useHashReveal.js'

const typeLabels = { site: '站点', command: '命令', playbook: '流程', fix: '修正' }
const query = ref('')
const type = ref('')
const from = ref('')
const to = ref('')
const ids = new Set(changelog.map(entry => entry.id))
const sorted = [...changelog].sort((a, b) => b.date.localeCompare(a.date))
const matches = computed(() => {
  const key = query.value.trim().toLowerCase()
  return sorted.filter(entry =>
    (!type.value || entry.type === type.value) &&
    (!from.value || entry.date >= from.value) &&
    (!to.value || entry.date <= to.value) &&
    [entry.id, entry.title, entry.summary, typeLabels[entry.type], ...(entry.commands || []), ...(entry.playbooks || [])]
      .some(value => value.toLowerCase().includes(key)))
})
function reset() {
  query.value = ''
  type.value = ''
  from.value = ''
  to.value = ''
}
const { follow } = useHashReveal({
  ids,
  isVisible: id => matches.value.some(entry => entry.id === id),
  reset
})
</script>

<template>
  <main class="sheet vp-raw">
    <header class="intro">
      <h1>更新日志</h1>
      <p>站点、命令与流程的变化。按日期倒序排列，可用关键词、类型和日期范围筛选。</p>
    </header>

    <section class="filters" aria-label="筛选更新记录">
      <div class="controls">
        <label>搜索记录
          <input v-model="query" type="search" placeholder="标题、说明或标识" />
        </label>
        <label>类型
          <select v-model="type">
            <option value="">全部类型</option>
            <option v-for="(label, key) in typeLabels" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label>起始日期
          <input v-model="from" type="date" />
        </label>
        <label>结束日期
          <input v-model="to" type="date" />
        </label>
      </div>
    </section>

    <div class="results">
      <span role="status">显示 <b>{{ matches.length }}</b> / {{ changelog.length }} 条记录</span>
      <button v-if="query || type || from || to" type="button" @click="reset">清除筛选</button>
    </div>
    <p v-if="!matches.length" class="empty">没有匹配的记录。</p>

    <article v-for="entry in matches" :key="entry.id" class="entry">
      <div class="meta">
        <time :datetime="entry.date">{{ entry.date }}</time>
        <span class="type" :class="entry.type">{{ typeLabels[entry.type] }}</span>
      </div>
      <h2 :id="entry.id" tabindex="-1"><a :href="`#${entry.id}`" @click="follow($event, entry.id)">{{ entry.title }}</a></h2>
      <p class="summary">{{ entry.summary }}</p>
      <p v-if="entry.commands?.length || entry.playbooks?.length" class="related">
        <template v-if="entry.commands?.length">相关命令
          <a v-for="id in entry.commands" :key="id" :href="withBase(`/#${id}`)">/pstack:{{ id }}</a>
        </template>
        <template v-if="entry.playbooks?.length">相关流程
          <a v-for="id in entry.playbooks" :key="id" :href="withBase(`/playbooks.html#${id}`)">{{ id }}</a>
        </template>
      </p>
      <p v-if="entry.links?.length" class="links">
        <a v-for="link in entry.links" :key="link.href" :href="link.href" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
      </p>
    </article>
  </main>
</template>

<style scoped>
.sheet { color: var(--vp-c-text-1); overflow-wrap: anywhere; }
.filters { padding: clamp(16px, 3vw, 24px); background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-divider); border-radius: 14px; }
.controls { display: grid; grid-template-columns: minmax(0, 2fr) repeat(3, minmax(0, 1fr)); gap: 12px; }
.controls label { font-size: 13px; font-weight: 600; }
.controls input, .controls select { display: block; width: 100%; min-width: 0; height: 42px; margin-top: 4px; padding: 0 10px; border: 1px solid var(--vp-c-divider); border-radius: 7px; background: var(--vp-c-bg); color: inherit; font: inherit; }
select { appearance: auto; }
.results { display: flex; align-items: center; justify-content: space-between; margin: 22px 0 10px; font-size: 14px; color: var(--vp-c-text-2); }
.results b { color: var(--vp-c-text-1); }
button, a { color: var(--vp-c-brand-1); }
button { cursor: pointer; }
a:hover, button:hover { text-decoration: underline; }
.sheet :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.empty { padding: 32px 0; }
.entry { padding: 24px 0; border-top: 1px solid var(--vp-c-divider); }
.meta { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--vp-c-text-2); }
.meta time { font-family: var(--vp-font-family-mono); }
.type { padding: 1px 9px; border-radius: 5px; font-size: 12px; font-weight: 600; }
.type.site { color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
.type.command { color: var(--vp-c-green-1); background: var(--vp-c-green-soft); }
.type.playbook { color: var(--vp-c-purple-1); background: var(--vp-c-purple-soft); }
.type.fix { color: var(--vp-c-yellow-1); background: var(--vp-c-yellow-soft); }
h2 { margin: 8px 0 6px; font-size: clamp(18px, 2.4vw, 22px); font-weight: 650; line-height: 1.4; scroll-margin-top: calc(var(--vp-nav-height, 64px) + 20px); }
h2 a { color: inherit; text-decoration: none; }
h2:target { border-radius: 3px; background: var(--vp-c-brand-soft); }
.summary { max-width: 72ch; line-height: 1.7; }
.related, .links { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; font-size: 13px; color: var(--vp-c-text-2); }
.related a, .links a { text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 720px) {
  .controls { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .controls label:first-child { grid-column: 1 / -1; }
}
</style>
