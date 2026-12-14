import { reactive, onMounted, onUnmounted, onBeforeUnmount, nextTick } from 'vue'

// Store per-view filters only in this tab's memory. Task text stays out of URLs.
const snapshots = new Map()
export function useSelection(page, initial, ids, onSelect) {
  const state = reactive({ ...initial, id: '' })
  let hash = ''
  let path
  const key = () => page + '#' + hash
  function save() {
    snapshots.set(key(), { ...state })
  }
  function restore() {
    hash = location.hash.slice(1)
    const id = ids.includes(hash) ? hash : ''
    Object.assign(state, snapshots.get(key()) || initial, { id })
    if (id) onSelect?.(id)
  }
  function pop() {
    if (location.pathname !== path || location.hash.slice(1) === hash) return
    save()
    restore()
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
