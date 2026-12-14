<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'

const props = defineProps({ text: String, items: Array, screenMenu: Boolean })
const { page } = useData()
const closeScreen = inject('close-screen')
const root = ref(null)
const toggle = ref(null)
const open = ref(false)
const menuId = computed(() => `nav-${props.screenMenu ? 'screen' : 'bar'}-${props.items[0].slug}`)
const current = computed(() => props.items.find(item => page.value.relativePath === item.slug + '.md'))
const href = item => withBase(item.slug === 'index' ? '/' : '/' + item.slug + '.html')

function select() {
  open.value = false
  if (props.screenMenu) closeScreen()
}

function escape() {
  if (!open.value) return
  open.value = false
  toggle.value.focus()
}

function closeOutside(event) {
  if (!root.value.contains(event.target)) open.value = false
}

watch(open, (expanded, _, onCleanup) => {
  if (!expanded) return
  document.addEventListener('click', closeOutside)
  document.addEventListener('keyup', closeOutside)
  onCleanup(() => {
    document.removeEventListener('click', closeOutside)
    document.removeEventListener('keyup', closeOutside)
  })
})
watch(() => page.value.relativePath, () => { open.value = false })
</script>

<template>
  <div ref="root" class="split-nav" :class="{ screen: screenMenu, active: current }" @keydown.esc="escape">
    <div class="heading">
      <a :href="href(items[0])" @click="select">{{ text }}</a>
      <button ref="toggle" type="button" :aria-label="text + '菜单'" :aria-expanded="open"
        :aria-controls="menuId" @click="open = !open">
        <span :class="open ? 'vpi-chevron-up' : 'vpi-chevron-down'" aria-hidden="true" />
      </button>
    </div>
    <div v-show="open" :id="menuId" class="options">
      <a v-for="item in items" :key="item.slug" :href="href(item)"
        :aria-current="current === item ? 'page' : undefined" @click="select">
        {{ item.text }}
      </a>
    </div>
  </div>
</template>

<style scoped>
.split-nav {
  position: relative;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
}
.heading, .heading a, button, .options a { display: flex; align-items: center; }
.heading { height: var(--vp-nav-height); }
.heading a { height: 100%; padding: 0 4px 0 16px; }
.active .heading, a:hover, button:hover, button[aria-expanded="true"] { color: var(--vp-c-brand-1); }
button {
  width: 32px;
  height: 36px;
  justify-content: center;
  border-radius: 7px;
  font-size: 16px;
  -webkit-tap-highlight-color: transparent;
}
button:hover, button[aria-expanded="true"], .options a:hover { background: var(--vp-c-bg-soft); }
:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: -2px; }
.options {
  position: absolute;
  top: calc(100% - 6px);
  left: 0;
  min-width: 176px;
  padding: 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-3);
}
.options a { justify-content: space-between; padding: 0 12px; min-height: 38px; border-radius: 7px; }
.options a[aria-current] { color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
.options a[aria-current]::after {
  content: '';
  width: 6px;
  height: 11px;
  margin: 0 4px 3px 12px;
  border: solid currentColor;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}
.screen { border-bottom: 1px solid var(--vp-c-divider); }
.screen .heading { height: 48px; }
.screen .heading a { flex: 1; padding: 0; }
.screen button { width: 44px; height: 44px; }
.screen .options { position: static; padding: 0 0 8px; border: 0; box-shadow: none; background: none; }
.screen .options a { min-height: 44px; }
</style>
