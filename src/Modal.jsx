import { useEffect, useId, useRef } from 'react'
import { useDialog } from './dialog'
import { pushEntry, release } from './nav'

export default function Modal({ title, onClose, children, noHistory }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  const id = useId()
  useDialog(ref, () => close.current())
  useEffect(() => { // le bouton « retour » ferme la fenêtre
    if (noHistory) return
    const e = pushEntry(() => close.current())
    return () => release(e)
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
