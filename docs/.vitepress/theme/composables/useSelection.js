import { reactive, onMounted, onUnmounted, onBeforeUnmount, nextTick } from 'vue'

// Keep task text in this tab's memory, never in URLs or history.state.
const snapshots = new Map()
let sequence = 0
function pushEntry(url) {
  const marker = window.navigation?.currentEntry ? {} : { quickrefEntry: performance.timeOrigin + '-' + ++sequence }
  history.pushState(marker, '', url)
}

export function useSelection(page, initial, ids, onSelect) {
  const state = reactive({ ...initial, id: '' })
  let hash = ''
  let path
  let key
  let editing = false
  // Two visits to the same anchor may have different filters.
  const entryKey = () => window.navigation?.currentEntry?.key ?? history.state?.quickrefEntry ?? page + '#' + hash
  function save(target = key) {
    snapshots.set(target, { filters: { ...state }, editing })
    if (snapshots.size > 100) snapshots.delete(snapshots.keys().next().value)
  }
  function restore() {
    hash = location.hash.slice(1)
    key = entryKey()
    const id = ids.includes(hash) ? hash : ''
    const snapshot = snapshots.get(key)
    editing = snapshot?.editing ?? false
    Object.assign(state, snapshot?.filters ?? initial)
    activate(id)
  }
  function activate(id) {
    state.id = id
    if (id) {
      onSelect?.(id)
      // Vue updates v-model before the filter's input handler runs.
      save()
    }
  }
  function pop() {
    if (location.pathname !== path || (location.hash.slice(1) === hash && entryKey() === key)) return
    save()
    restore()
  }
  function select(id) {
    if (hash !== id) {
      if (!editing) save()
      hash = id
      if (editing) history.replaceState(history.state, '', '#' + id)
      else pushEntry('#' + id)
      key = entryKey()
      editing = false
    }
    activate(id)
  }
  function clearId() {
    if (!hash) return
    // The first filter edit starts a new entry. Selecting a result finishes
    // that entry so Back returns to the previous selection in one step.
    hash = state.id = ''
    pushEntry(location.pathname + location.search)
    key = entryKey()
    editing = true
  }
  function follow(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    select(id)
  }
  onMounted(() => {
    path = location.pathname
    restore()
    window.addEventListener('hashchange', pop)
    window.addEventListener('popstate', pop)
  })
  onBeforeUnmount(() => {
    save()
    // VitePress replaces the outgoing history.state with a scroll position.
    if (!window.navigation?.currentEntry) save(page + '#' + hash)
  })
  onUnmounted(() => {
    window.removeEventListener('hashchange', pop)
    window.removeEventListener('popstate', pop)
  })
  return { state, select, clearId, follow }
}

export async function reveal(id) {
  await nextTick()
  const node = document.getElementById(id)
  node?.focus({ preventScroll: true })
  node?.scrollIntoView({ block: 'nearest' })
}
