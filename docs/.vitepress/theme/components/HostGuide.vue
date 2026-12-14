<script setup>
import { onMounted } from 'vue'
import baseline from '../../../data/baseline.json'
import { upstream } from '../../../data/relations.mjs'

const host = defineModel({ required: true })
const key = 'pstack-quickref.host'
onMounted(() => {
  try {
    if (localStorage.getItem(key) === 'cursor') host.value = 'cursor'
  } catch {
    // Storage may be unavailable in a restricted browser.
  }
})
function selectHost(value) {
  host.value = value
  try {
    localStorage.setItem(key, value)
  } catch {
    // Keep the selection for the current page.
  }
}
</script>

<template>
  <div class="host-guide">
    <div class="switcher" role="group" aria-label="命令环境">
      <button v-for="(name, value) in { claude: 'Claude Code', cursor: 'Cursor' }" :key="value"
        type="button" :aria-pressed="host === value" @click="selectHost(value)">{{ name }}</button>
    </div>
    <span>pstack {{ baseline.version }} · {{ baseline.checked }} 核对</span>
    <a :href="`${upstream}/docs/harness/claude-code.md#cursor-only-features`" target="_blank" rel="noopener noreferrer">环境差异 ↗</a>
  </div>
</template>

<style scoped>
.host-guide, .switcher { display: flex; align-items: center; }
.host-guide { flex-wrap: wrap; gap: 8px 14px; margin-bottom: 18px; color: var(--vp-c-text-2); font-size: 13px; }
.switcher { background: var(--vp-c-bg-soft); border: 1px solid var(--vp-c-divider); border-radius: 10px; padding: 3px; }
button { min-height: 36px; padding: 0 12px; border-radius: 7px; font-weight: 600; }
button[aria-pressed="true"] { color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
a { color: var(--vp-c-brand-1); }
button:focus-visible, a:focus-visible { outline: 2px solid var(--vp-c-brand-1); }
</style>
