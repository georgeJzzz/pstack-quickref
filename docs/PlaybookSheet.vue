<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import records from './playbooks.json'
import commands from './commands.json'

const query = ref('')
const group = ref('')
const search = ref(null)
const groups = [...new Set(records.map(row => row.group))]
const commandIds = new Set(commands.map(command => command.id))
const matches = computed(() => {
  const key = query.value.trim().toLowerCase()
  return records.filter(row => (!group.value || row.group === group.value) &&
    [row.id, row.group, row.title, row.when, row.output].some(value => value.toLowerCase().includes(key)))
})
const sections = computed(() => groups.map(name => ({ name, rows: matches.value.filter(row => row.group === name) })).filter(section => section.rows.length))
function reset() {
  query.value = ''
  group.value = ''
  search.value?.focus()
}
</script>

<template>
  <div class="directory vp-raw"><main>
    <h1>Playbook <em>流程目录</em></h1>
    <p class="intro">在 <code>/pstack:poteto-mode</code> 后描述目标。根据任务场景选择流程，对照每条流程的交付结果。</p>
    <form @submit.prevent><label>搜索流程<input ref="search" v-model="query" type="search" placeholder="流程名称、任务描述或英文标识"></label><label>任务分组<select v-model="group"><option value="">全部分组</option><option v-for="name in groups" :key="name">{{ name }}</option></select></label></form>
    <div class="bar"><small role="status">显示 {{ matches.length }} / {{ records.length }} 条流程</small><button v-if="query || group" type="button" @click="reset">清除筛选</button></div>
    <p v-if="!matches.length">没有匹配的流程。请更换关键词或分组。</p>
    <section v-for="section in sections" :key="section.name"><h2>{{ section.name }}</h2><div class="grid">
      <article v-for="row in section.rows" :id="row.id" :key="row.id">
        <div class="top"><h3><a :href="`#${row.id}`">{{ row.id }}</a></h3><nav class="languages" :aria-label="`${row.id} 原文`">
          <a :href="`https://github.com/pstack-pro/pstack-claude-zh/blob/main/skills/poteto-mode/playbooks/${row.id}.md`" target="_blank" rel="noopener noreferrer" :aria-label="`${row.id} 中文原文（新标签页）`">zh-cn</a>
          <a v-if="row.id !== 'orchestrate'" :href="`https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/${row.id}.md`" target="_blank" rel="noopener noreferrer" :aria-label="`${row.id} 英文原文（新标签页）`">en</a>
        </nav></div>
        <span class="subtitle">{{ row.title }}</span><p>{{ row.when }}</p><p class="result"><span>交付结果</span>{{ row.output }}</p>
        <details v-if="row.skills.length" class="skills"><summary>使用的其他 skill <span class="total">{{ row.skills.length }} 项</span><span class="peek"> · {{ row.skills.slice(0, 3).join(' · ') }}{{ row.skills.length > 3 ? ' …' : '' }}</span></summary>
          <div class="links"><template v-for="skill in row.skills" :key="skill"><a v-if="commandIds.has(skill)" :href="withBase(`/#${skill}`)" target="_blank" rel="noopener noreferrer">{{ skill }}</a><span v-else class="external">{{ skill }}（表外）</span></template></div>
        </details><div v-else class="none">正文未点名其他 skill</div>
      </article>
    </div></section>
  </main></div>
</template>

<style scoped>

*{box-sizing:border-box}
.directory{margin:0;color:#202333;background:#f6f7fa;font:15px/1.6 Inter,"Microsoft YaHei",sans-serif}
main{width:min(1248px,92%);margin:auto}
header{display:flex;align-items:baseline;gap:18px;padding:17px 0;border-bottom:1px solid #d5d8e1;color:#606578;font-size:13px}
header b{color:#252750;font:750 22px/1.1 Inter,sans-serif;letter-spacing:-1px}
main{padding:28px 0 65px}
h1,h2,h3,p{margin:0}
h1{font:700 clamp(30px,4vw,48px)/1.25 Inter,"Microsoft YaHei",sans-serif;letter-spacing:-.045em}
h1 em{font-style:normal;color:#44456c}
.intro{margin:8px 0 22px;color:#545969}
code,.peek,.languages{font-family:Consolas,monospace}
form{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
label{display:flex;align-items:center;gap:10px;color:#4f5365;font-size:13px}
label:first-child{flex:1}
input,select{min-width:0;padding:9px 12px;background:white;border:1px solid #c7cad8;border-radius:7px;font:inherit;color:#252835}
input{flex:1}
.bar{display:flex;align-items:center;justify-content:space-between;min-height:34px;color:#5e6274}
.bar button{border:0;background:none;color:#504c99;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
h2{display:flex;align-items:center;gap:14px;margin:24px 0 10px;font-size:18px}
h2:after{content:'';flex:1;border-top:1px solid #d9dbe4}
article{min-width:0;border:1px solid #dbdce6;border-radius:12px;background:white;padding:18px 20px 10px;display:flex;flex-direction:column}
article:target{outline:2px solid #6663a8}
.top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}
h3{font:650 22px/1.25 Consolas,monospace;letter-spacing:-.055em;overflow-wrap:anywhere}
a{color:#49458f;text-underline-offset:3px}
h3 a{color:#22243a;text-decoration:none}
a:hover{text-decoration:underline}
.languages{display:flex;margin-left:auto;gap:6px;align-items:center;font-size:13px}
.languages a{padding:3px;color:#595582}
.subtitle{color:#66697b;margin:1px 0 15px;font-size:14px}
.result{display:flex;gap:10px;margin:10px 0 16px;align-items:baseline;font-size:14px}
.result span{flex:none;color:#606476;font-size:12px}
.skills,.none{margin-top:auto;border-top:1px solid #e6e7ed;padding-top:4px}
.skills summary{cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;list-style-position:inside;color:#43455b;font-size:13px;padding:7px 0}
.total,.peek,.none,.external{color:#64687b}
.peek,.none,.external{font-size:13px}
.skills[open] .peek{display:none}
.links{display:flex;gap:6px;flex-wrap:wrap;padding:4px 0 6px}
.links a{background:#f2f1fa;border-radius:5px;padding:3px 7px;font:13px/1.5 Consolas,monospace;overflow-wrap:anywhere;max-width:100%}
:focus-visible{outline:2px solid #5953a5;outline-offset:2px}
@media(max-width:1000px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:650px){.grid{grid-template-columns:minmax(0,1fr)}
main{padding-top:18px}
form{display:grid;gap:8px}
label{min-width:0}
select{flex:1}
.languages a,.skills summary{display:inline-flex;align-items:center;min-height:44px}
.skills summary{display:list-item;line-height:30px}
.top{align-items:center}
.subtitle{margin-bottom:8px}
}

article { scroll-margin-top: 80px; }
input, select { background: white; }
</style>
