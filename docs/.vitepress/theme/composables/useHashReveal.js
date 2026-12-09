import { nextTick, onMounted, onUnmounted } from 'vue'

export function useHashReveal({ ids, isVisible, reset }) {
  async function reveal() {
    const id = window.location.hash.slice(1)
    if (!ids.has(id)) return
    if (!isVisible(id)) reset?.()
    await nextTick()
    const title = document.getElementById(id)
    title?.focus({ preventScroll: true })
    title?.scrollIntoView({ block: 'start' })
  }

  function follow(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (window.location.hash !== `#${id}`) window.location.hash = id
    else reveal()
  }

  onMounted(() => {
    reveal()
    window.addEventListener('hashchange', reveal)
  })
  onUnmounted(() => window.removeEventListener('hashchange', reveal))

  return { follow }
}
