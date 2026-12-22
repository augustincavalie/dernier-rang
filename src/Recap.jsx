import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export const RECAP_YEAR = 2027 // année du prochain récap (sortie en décembre)

// Carte d'entrée, en bas de la page Stats
export function RecapCard({ onOpen }) {
  return (
    <button className="recap-card" onClick={onOpen}>
      <div className="rc-txt">
        <b>TON RÉCAP</b><strong>{RECAP_YEAR}</strong>
        <span className="rc-when">Arrive en décembre</span><small>Touche pour voir</small>
      </div>
      <div className="rc-art" aria-hidden="true" />
    </button>
  )
}

// Écran : aperçu verrouillé + compteur de séances
export default function Recap({ onBack }) {
  const [n, setN] = useState(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    supabase.from('screenings').select('id', { count: 'exact', head: true })
      .gte('seen_on', `${RECAP_YEAR}-01-01`).lte('seen_on', `${RECAP_YEAR}-12-31`)
      .then(({ count }) => setN(count || 0))
  }, [])
  return (
    <div className="page recap-page">
      <header><button className="pill" onClick={onBack}>‹ Stats</button><h1>RÉCAP {RECAP_YEAR}</h1></header>
      <div className="rp-card" role="img" aria-label="Aperçu verrouillé de ton récap, débloqué en décembre">
        <div className="rp-blur">
          <div className="rp-bars">{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i === 0 ? 'on' : ''} />)}</div>
          <small>DERNIER RANG</small>
          <strong>{RECAP_YEAR}</strong>
          <em>TON ANNÉE EN SALLE</em>
          <div className="rp-lines"><i style={{ width: '78%' }} /><i style={{ width: '56%' }} /><i style={{ width: '38%' }} /></div>
          <div className="rp-cal">{Array.from({ length: 45 }, (_, k) => <i key={k} className={[3, 4, 11, 12, 13, 19, 22, 23, 24, 31, 32, 38, 41].includes(k) ? 'on' : ''} />)}</div>
        </div>
        <div className="rp-lock">
          <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /><path d="M12 15v2" stroke="#ff2e93" /></svg>
          <b>DÉBLOQUÉ EN DÉCEMBRE</b>
        </div>
      </div>
      {n !== null && (
        <div className="rp-wait">
          {n > 0
            ? <><b>En attendant : {n} séance{n > 1 ? 's' : ''}</b><span>déjà comptée{n > 1 ? 's' : ''} pour ton récap</span></>
            : <><b>En attendant…</b><span>tes séances de {RECAP_YEAR} seront comptées pour ton récap</span></>}
        </div>
      )}
    </div>
  )
}
