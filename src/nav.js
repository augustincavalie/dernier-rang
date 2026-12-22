import { useEffect, useRef, useState } from 'react'

// Historique du navigateur : chaque écran, fenêtre ou sous-page ouverte ajoute une entrée numérotée (sa profondeur).
// « Retour » (ou le geste du téléphone) ferme alors l'élément du dessus au lieu de quitter l'appli.
const stack = []
let guard = null
export const setGuard = (g) => { guard = g } // garde « modifications non enregistrées » (un formulaire peut intercepter la sortie)
export const runGuard = () => !!(guard && guard())

export function pushEntry(close, url) {
  const e = { close, dead: false }
  stack.push(e)
  window.history.pushState({ dr: stack.length }, '', url ?? undefined)
  return e
}
export const replaceUrl = (url) => window.history.replaceState({ dr: stack.length }, '', url)

function flush() { // retire de l'historique les entrées déjà fermées qui sont tout en haut
  let k = 0
  while (stack.length && stack[stack.length - 1].dead) { stack.pop(); k++ }
  if (k) window.history.go(-k)
}
let pending = false
export function release(e) { // l'élément a été fermé autrement que par « retour »
  if (!e || e.dead) return
  e.dead = true
  if (!pending) { pending = true; queueMicrotask(() => { pending = false; flush() }) }
}
export const entryLive = (e) => !!e && !e.dead

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    const d = window.history.state && typeof window.history.state.dr === 'number' ? window.history.state.dr : 0
    if (d > stack.length) { window.history.go(stack.length - d); return } // « avancer » vers un écran qui n'existe plus
    const gone = stack.splice(d, stack.length - d)
    for (let i = gone.length - 1; i >= 0; i--) { const e = gone[i]; if (!e.dead) { e.dead = true; e.close() } }
    flush()
  })
}

// État « ouvert / fermé » (page, sous-page) lié à l'historique.
export function useStacked() {
  const [v, setV] = useState(null)
  const e = useRef(null)
  useEffect(() => { if (v == null && e.current) { release(e.current); e.current = null } })
  useEffect(() => () => { if (e.current) release(e.current) }, [])
  const open = (x) => { if (v == null || !entryLive(e.current)) e.current = pushEntry(() => setV(null)); setV(x) }
  const close = () => { if (entryLive(e.current)) window.history.back(); else setV(null) }
  return [v, open, close]
}
