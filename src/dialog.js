import { useEffect, useRef } from 'react'

const tops = [] // fenêtres ouvertes : Échap ne ferme que celle du dessus
const FOCUSABLE = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

// Focus dans la fenêtre à l'ouverture, retenu à l'intérieur avec Tab, Échap pour fermer, focus rendu à la fermeture.
export function useDialog(ref, onEscape, active = true) {
  const esc = useRef(onEscape)
  esc.current = onEscape
  useEffect(() => {
    const el = ref.current
    if (!active || !el) return
    const prev = document.activeElement, me = {}
    tops.push(me)
    el.focus()
    const key = (e) => {
      if (tops[tops.length - 1] !== me) return
      if (e.key === 'Escape') { e.preventDefault(); esc.current() }
      if (e.key === 'Tab') {
        const f = [...el.querySelectorAll(FOCUSABLE)]
        if (!f.length) { e.preventDefault(); return }
        const a = document.activeElement
        if (e.shiftKey && (a === f[0] || a === el)) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
      }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); tops.splice(tops.indexOf(me), 1); if (prev && document.contains(prev)) prev.focus?.() }
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
}
