import { useEffect, useRef, useState } from 'react'
import { useDialog } from './dialog'
import { supabase } from './supabase'
import { FAMILIES } from './Badges'

// Écran affiché une seule fois, juste après la toute première séance enregistrée.
export default function Reward({ onClose, onStats }) {
  const [row, setRow] = useState(null)
  const box = useRef(null)
  useDialog(box, onClose, !!row)
  useEffect(() => {
    supabase.from('screenings').select('*').limit(1).then(({ data }) => setRow(data?.[0] || null))
  }, [])
  if (!row) return null
  const rows = [row]
  const unlocked = FAMILIES.filter((f) => f.val(rows) >= f.levels[0])
  const habitue = FAMILIES.find((f) => f.n === 'Habitué')
  return (
    <div className="tour reward" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Première séance enregistrée">
      <div className="tour-dim" />
      <div className="tour-card mid">
        <img className="tour-logo" src="/logo-ticket.png" alt="Dernier Rang" />
        <div className="tour-emo">🎉</div>
        <h1>PREMIÈRE SÉANCE ENREGISTRÉE</h1>
        <p><b>{row.title}</b> ouvre ton carnet. Bravo, le plus dur est fait !</p>
        {unlocked.length > 0 && <div className="rw-box"><small>BADGE DÉBLOQUÉ</small>{unlocked.map((f) => <b key={f.n}>{f.e} {f.n}</b>)}</div>}
        {habitue && <div className="rw-box"><small>PROCHAIN BADGE : {habitue.e} {habitue.n.toUpperCase()}</small>
          <div className="prog"><i style={{ width: `${(1 / habitue.levels[0]) * 100}%` }} /></div>
          <small>1 / {habitue.levels[0]} séances</small></div>}
        <p className="small">Tes stats du mois sont déjà à jour : elles s’enrichissent à chaque séance.</p>
        <div className="tour-btns">
          <button className="btn out" onClick={onClose}>Continuer</button>
          <button className="btn pink" onClick={onStats}>Voir mes stats</button>
        </div>
      </div>
    </div>
  )
}
