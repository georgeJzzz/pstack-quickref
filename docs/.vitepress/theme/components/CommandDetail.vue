<script setup>
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { formatCommand } from '../../../data/command-format.mjs'
import { sourceUrl, stepSource } from '../../../data/relations.mjs'
import { booksUsing, correction, titleOf, sceneLink, skillLink } from '../../../data/guide.mjs'
import tools from '../../../data/tools.json'
import principles from '../../../data/principles.json'
import CopyButton from './CopyButton.vue'

const props = defineProps({ command: Object, host: String, inline: Boolean })
const nameOf = id => formatCommand('/pstack:' + id, props.host)
const info = computed(() => tools[props.command.id])
const example = computed(() => formatCommand(props.command.example, props.host))
const books = computed(() => booksUsing(props.command.id))
</script>

<template>
  <section class="detail">
    <div class="row apart"><h3>{{ titleOf(command.id) }}</h3>
      <div class="sources"><a :href="sourceUrl('zh', command.id)">中文源 ↗</a><a :href="sourceUrl('en', command.id)">英文源 ↗</a></div>
    </div>
    <div v-if="!inline" class="row apart command"><code>{{ nameOf(command.id) }}</code><CopyButton :text="nameOf(command.id)" label="复制命令" /></div>
    <small>Cursor · /{{ command.id }}　Claude Code · /pstack:{{ command.id }}</small>
    <div class="row topics"><span v-for="tag in command.tags" :key="tag" class="badge">{{ tag }}</span></div>
    <p class="section-title">适用时机与机制</p>
    <p>{{ command.zh }}</p><p lang="en" class="muted">{{ command.en }}</p>
    <p v-if="command.hostNote" class="notice">{{ command.hostNote }}</p>
    <template v-if="info">
      <p class="section-title">提供什么</p><p>{{ info.input }}</p>
      <p class="section-title">你会得到</p><p>{{ info.output }}</p>
      <p v-if="command.id === 'sharpen'">下一步建议 <a href="#poteto-mode">{{ nameOf('poteto-mode') }}</a> + 核对后的提示词</p>
    </template>
    <template v-else>
      <p class="section-title">一句话纠偏</p>
      <a :href="withBase(skillLink(command.id))">{{ correction(command.id) }} →</a>
    </template>
    <div class="prompt"><code>{{ example }}</code><CopyButton :text="example" :name="'复制 ' + command.id + ' 完整示例'" /></div>
    <p v-if="info" class="comparison"><strong>怎么选</strong>　{{ info.difference }} <a :href="'#' + info.compare">{{ nameOf(info.compare) }}</a>。</p>
    <div v-if="books.length" class="row"><small>流程引用</small><a v-for="book in books" :key="book.id" class="link" :href="withBase(sceneLink(book.id))">{{ book.title }}</a></div>
    <a v-if="command.id === 'poteto-mode'" :href="withBase('/guide.html')">查看主流程图解 →</a>
    <a v-if="principles[command.id] && !books.length" :href="withBase(sceneLink(principles[command.id].scenario))">查看建议场景 →</a>
    <div class="references-block">
      <details v-if="command.calls.length || command.externalSkills?.length" class="references">
        <summary>使用的其他 skill <span>{{ command.calls.length + (command.externalSkills?.length || 0) }} 项</span><span v-if="command.calls.length" class="peek"> · {{ command.calls.slice(0, 3).map(call => call.id).join(' · ') }}{{ command.calls.length > 3 ? ' …' : '' }}</span></summary>
        <ul class="relations">
          <li v-for="link in command.calls" :key="link.id"><a :href="`#${link.id}`">{{ nameOf(link.id) }}</a> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
          <li v-for="link in command.externalSkills" :key="link.id"><strong>{{ link.id }}（表外技能）</strong> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
        </ul>
      </details>
      <p v-else class="muted">未列出直接使用的其他 skill。</p>
      <details v-if="command.related?.length" class="references">
        <summary>参考与后续建议 <span>{{ command.related.length }} 项</span></summary>
        <ul class="relations">
          <li v-for="link in command.related" :key="link.id"><a :href="`#${link.id}`">{{ nameOf(link.id) }}</a> · <a :href="stepSource(command.id, link.line)">依据</a><span>{{ link.note }}</span></li>
        </ul>
      </details>
    </div>
  </section>
</template>
<style scoped>
.detail { font-size: 14px; }
.detail h3 { font-size: 19px; }
.topics { margin-top: 8px; }
.command { margin: 10px 0 4px; font-size: 17px; color: var(--accent); }
.command code { font-weight: 650; }
.section-title { margin-top: 12px; }
p.muted, .notice { margin-top: 6px; }
.notice, .comparison { font-size: 13px; color: var(--muted); margin-bottom: 12px; }
.prompt { margin: 14px 0; }
.references-block { margin-top: 12px; border-top: 1px solid var(--line); padding-top: 8px; }
summary { font-weight: 550; padding: 4px 0; }
.peek, summary span { color: var(--muted); font-size: 12px; }
.references[open] .peek { display: none; }
li { margin: 6px 0; }
li span { display: block; font-size: 13px; }
</style>
