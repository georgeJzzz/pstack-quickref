<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { playbooks } from '../../../data/index.js'
import scenarios from '../../../data/scenarios.json'
import { sceneLink, skillLink, titleOf } from '../../../data/guide.mjs'
import { sourceUrl } from '../../../data/relations.mjs'
import { formatCommand } from '../../../data/command-format.mjs'
import { useSelection } from '../composables/useSelection.js'
import HostGuide from './HostGuide.vue'
import CopyButton from './CopyButton.vue'

const host = ref('claude')
const stages = [
  {
    title: '选择流程', from: '目标与验收', to: '修复缺陷', label: '入口', branch: '大型、跨系统或没有合适流程时，交给 figure-it-out。',
    heading: '先说清楚，怎样才算修好？',
    body: '主会话先复述目标与最小改动范围，再匹配流程，把对应步骤写入待办。本例有可复现的异常，适合 bug-fix。',
    example: '提供出现问题的页面、漂移间隔和预期结果。这里只检查静置时的位置，保留用户主动滚动。',
    links: ['poteto-mode','figure-it-out'], anchor: 'playbooks'
  },
  {
    title: '拆解任务', from: '主会话规划', to: '子代理调查', label: '本例', branch: '只应用任务触发的原则。调查与修复可以先后委派，主会话负责验收。',
    heading: '先记录漂移，再追踪来源',
    body: '缺陷流程要求在故障界面复现。主会话明确范围，子代理调查受影响代码与历史。先找到最早出错的环节，避免在末端强行重置滚动位置。',
    example: '给出可复现的页面和操作。先记录空闲时 scrollTop 的变化，再查最近的滚动相关改动。',
    links: ['why','principle-fix-root-causes','principle-guard-the-context-window'], anchor: 'principles'
  },
  {
    title: '验证假设', from: '排除候选原因', to: '最小修复', label: '条件', branch: '可独立的问题才并行。跨函数先用 architect，本地测试成本低时用 tdd。',
    heading: '用实际记录选出修复方案',
    body: '主会话按角色配置和任务难度分配工作。调查时用运行记录逐个排除假设，只保留有证据的改动。需要多个候选方案时才做并行比较。',
    example: '提供已知线索即可。可以分别查看定时器和布局变化，验证哪一处与漂移同时发生。750ms 只是线索。',
    links: ['setup-pstack','architect','tdd','swarm'], anchor: 'subagents'
  },
  {
    title: '复验交付', from: '同界面重试', to: '前后证据', label: '验收', branch: '未复现或换了验证界面都要说明。提交与开 PR 遵守你的授权范围。',
    heading: '回到原页面，复跑同一组操作',
    body: '用最初的复现步骤检验改动，保留失败在前、通过在后的证据。说明根因、修复、复验结果和仍未验证的部分。',
    example: '核对静置 10 秒的滚动记录，再确认手动滚动正常。单元测试只能补充其中一部分证据。',
    links: ['principle-prove-it-works','principle-sequence-verifiable-units'], anchor: 'writing-the-reply'
  }
]
const ids = stages.map((_, i) => 'stage-' + (i + 1))
const { state, select } = useSelection('guide', {}, ids)
const index = computed(() => Math.max(0, ids.indexOf(state.id)))
const current = computed(() => stages[index.value])
const prompt = computed(() => formatCommand('/pstack:poteto-mode ' + scenarios['bug-fix'].sample, host.value))
</script>

<template>
  <main class="sheet quick">
    <header class="intro">
      <div><h1>主流程图解</h1><p>跟着一次滚动漂移修复，看懂 {{ formatCommand('/pstack:poteto-mode', host) }} 如何工作。</p></div>
      <HostGuide v-model="host" />
    </header>
    <section class="panel">
      <div class="row apart"><span class="eyebrow">案例 · 滚动漂移</span><a :href="withBase(sceneLink('bug-fix'))">试算这个场景 →</a></div>
      <div class="prompt"><code>{{ prompt }}</code><CopyButton :text="prompt" label="复制完整指令" /></div>
      <nav class="stages" aria-label="图解阶段">
        <button v-for="(step, i) in stages" :key="step.title" :aria-pressed="i === index" @click="select(ids[i])">
          <span class="mono">0{{ i + 1 }}</span>{{ step.title }}
        </button>
      </nav>
      <div class="columns">
        <div class="diagram">
          <div v-for="(step, i) in stages.slice(0, index + 1)" :key="step.title" class="flow" :class="{ current: i === index }">
            <small>0{{ i + 1 }}</small><span>{{ step.from }}</span><b>→</b><span>{{ step.to }}</span>
          </div>
          <p class="branch">{{ current.branch }}</p>
        </div>
        <section class="notes" aria-live="polite">
          <span class="eyebrow">{{ current.label }} · 0{{ index + 1 }} / 04</span>
          <h2>{{ current.heading }}</h2><p>{{ current.body }}</p>
          <p class="section-title">本例中你可以做什么</p><p>{{ current.example }}</p>
          <div class="row">
            <a v-for="id in current.links" :key="id" class="link" :href="withBase(skillLink(id))" :title="titleOf(id)">{{ formatCommand('/pstack:' + id, host) }}</a>
          </div>
          <div class="row apart">
            <div class="sources"><a :href="sourceUrl('en', 'poteto-mode') + '#' + current.anchor">主流程原文 ↗</a><a :href="sourceUrl('zh', 'bug-fix', true)">缺陷流程中译 ↗</a></div>
            <button class="pill" @click="select(ids[(index + 1) % ids.length])">{{ index === 3 ? '从头查看' : '下一阶段 →' }}</button>
          </div>
        </section>
      </div>
    </section>
    <p class="muted footer">四个阶段用于讲解本例。其他任务会采用不同路径。<a :href="withBase('/playbooks.html')">浏览全部 {{ playbooks.length }} 个 Playbook →</a></p>
  </main>
</template>
<style scoped>
.quick .prompt { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; }
.stages { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 22px 0; }
.stages button { border: 1px solid var(--line); border-radius: 10px; padding: 15px 8px; font-weight: 600; }
.stages button:hover, .stages [aria-pressed=true] { background: var(--wash); border-color: var(--accent); color: var(--accent); }
.stages .mono { margin-right: 10px; font-size: 13px; }
.diagram { background: radial-gradient(var(--line) .9px, transparent 1px) 0 0 / 16px 16px, var(--soft); border-radius: 12px; padding: clamp(15px, 2.4vw, 38px); align-self: stretch; }
.flow { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 10px; align-items: center; position: relative; }
.flow + .flow { margin-top: 20px; }
.flow + .flow::before { content: ''; position: absolute; height: 20px; bottom: 100%; left: 78%; border-left: 2px dotted var(--vp-c-border); }
.flow span { padding: 12px 3px; text-align: center; font-weight: 600; background: var(--paper); border: 1px solid var(--vp-c-border); border-radius: 9px; }
.flow.current span { background: var(--accent); color: var(--vp-c-bg); border-color: var(--accent); }
.branch { margin-top: 22px; padding: 12px; background: var(--paper); border-left: 3px solid var(--accent); color: var(--muted); font-size: 14px; }
.notes h2 { margin: 8px 0 12px; }
.notes .row, .footer { margin-top: 18px; }
@media(max-width: 700px) {
  .stages { grid-template-columns: 1fr 1fr; }
  .stages button { padding: 10px 4px; }
  .quick .prompt { display: grid; }
  .flow { gap: 5px; font-size: 13px; }
  .notes { padding-top: 10px; }
}
</style>
