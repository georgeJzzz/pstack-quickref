<script setup>
import { ref, watch, onUnmounted } from 'vue'
const props = defineProps({ text: String, label: { type: String, default: '复制示例' }, name: String })
const status = ref('')
let timer
watch(() => props.text, () => { status.value = '' })
onUnmounted(() => clearTimeout(timer))
async function copy() {
  const text = props.text
  try {
    await navigator.clipboard.writeText(text)
    if (text !== props.text) return
    status.value = '已复制'
  } catch {
    status.value = '请手动复制'
  }
  clearTimeout(timer)
  timer = setTimeout(() => { status.value = '' }, 2600)
}
</script>
<template>
  <button type="button" class="copy" :aria-label="name || label" @click.stop="copy"><span aria-live="polite">{{ status || label }}</span></button>
</template>
