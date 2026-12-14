import { reactive, onMounted, onUnmounted, onBeforeUnmount, nextTick } from 'vue'

// Store per-view filters only in this tab's memory. Task text stays out of URLs.
const snapshots = new Map()
export function useSelection(page, initial, ids, onSelect, { keepFiltersOnHashChange = false } = {}) {
  const state = reactive({ ...initial, id: '' })
  let hash = ''
  let path
  const key = () => page + '#' + hash
  function save() {
    snapshots.set(key(), { ...state })
  }
  function restore(keepFilters = false) {
    hash = location.hash.slice(1)
    const id = ids.includes(hash) ? hash : ''
    if (!keepFilters || !id) Object.assign(state, snapshots.get(key()) || initial)
    state.id = id
    if (id) onSelect?.(id)
  }
  function pop(event) {
    if (location.pathname !== path || location.hash.slice(1) === hash) return
    save()
    // VitePress emits hashchange for in-page links. Back and forward fire popstate first.
    restore(keepFiltersOnHashChange && event.type === 'hashchange')
  }
  function select(id) {
    if (hash !== id) {
      save()
      hash = id
      history.pushState({ ...history.state, scrollPosition: scrollY }, '', id ? '#' + id : location.pathname)
    }
    state.id = id
    onSelect?.(id)
  }
  function clearId() {
    if (!hash) return
    hash = state.id = ''
    history.replaceState(history.state, '', location.pathname)
  }
  onMounted(() => {
    path = location.pathname
    restore()
    window.addEventListener('hashchange', pop)
    window.addEventListener('popstate', pop)
  })
  onBeforeUnmount(save)
  onUnmounted(() => {
    window.removeEventListener('hashchange', pop)
    window.removeEventListener('popstate', pop)
  })
  return { state, select, clearId }
}

export async function reveal(id) {
  await nextTick()
  const node = document.getElementById(id)
  node?.focus({ preventScroll: true })
  node?.scrollIntoView({ block: 'nearest' })
}
