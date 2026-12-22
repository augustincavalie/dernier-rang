import { useEffect, useId, useRef } from 'react'

const stack = [] // fenêtres ouvertes, la dernière est celle du dessus (Échap ne ferme qu'elle)

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  const id = useId()
  useEffect(() => {
    const el = ref.current, prev = document.activeElement, me = {}
    stack.push(me)
    el?.focus()
    const key = (e) => {
      if (stack[stack.length - 1] !== me) return
      if (e.key === 'Escape') { e.preventDefault(); close.current() }
      if (e.key === 'Tab' && el) { // le focus reste dans la fenêtre
        const f = [...el.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
        if (!f.length) { e.preventDefault(); return }
        const a = document.activeElement
        if (e.shiftKey && (a === f[0] || a === el)) { e.preventDefault(); f[f.length - 1].focus() }
        else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
      }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); stack.splice(stack.indexOf(me), 1); if (prev && document.contains(prev)) prev.focus?.() }
  }, [])
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} onClick={(e) => e.stopPropagation()}>
        <header><h1 id={id}>{title}</h1><button className="x" onClick={onClose} aria-label="Fermer">✕</button></header>
        {children}
      </div>
    </div>
  )
}
