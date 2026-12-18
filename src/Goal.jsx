import { useState } from 'react'

const monthKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
export const countThisMonth = (rows) => rows.filter((r) => r.seen_on?.startsWith(monthKey())).length

// Carte de l'accueil : jauge de l'objectif du mois (facultatif, jamais de message négatif).
export function GoalCard({ rows, goal, onOpen }) {
  const n = countThisMonth(rows), done = n >= goal
  const month = new Date().toLocaleDateString('fr-FR', { month: 'long' })
  const R = 34, C = 2 * Math.PI * R
  return (
    <button className={'goal-card' + (done ? ' done' : '')} onClick={onOpen} aria-label="Objectif du mois">
      <svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true">
        <circle cx="42" cy="42" r={R} fill="none" stroke="#28294a" strokeWidth="9" />
        <circle cx="42" cy="42" r={R} fill="none" stroke="var(--cy)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, n / goal))} transform="rotate(-90 42 42)" />
        {done ? <path d="M29 43l9 9 18-19" fill="none" stroke="var(--cy)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /> : <text x="42" y="50" textAnchor="middle" fontFamily="Anton" fontSize="22" fill="#fff">{n}/{goal}</text>}
      </svg>
      <span className="goal-txt">
        <small>{done ? 'OBJECTIF ATTEINT' : `OBJECTIF DE ${month.toUpperCase()}`}</small>
        <b>{n} séance{n > 1 ? 's' : ''} sur {goal}</b>
        <em>{done ? `Bien joué, ${month} est réussi !` : `Encore ${goal - n} pour y arriver`}</em>
      </span>
    </button>
  )
}

// Choix de l'objectif : 2, 4, 6, 8 ou un autre nombre. Sans pression : modifiable ou retirable à tout moment.
export function GoalPicker({ value, onSave, onClear }) {
  const [v, setV] = useState(value || 4)
  const [custom, setCustom] = useState('')
  const preset = [[2, 'Tranquille'], [4, 'Régulier'], [6, 'Passionné'], [8, 'Accro']]
  const n = custom !== '' ? Math.round(+custom) : v
  const ok = n >= 1 && n <= 31
  return (
    <>
      <p className="small left">Combien de séances par mois, pour te faire plaisir ? C'est facultatif, sans pression : tu peux le changer ou le retirer quand tu veux. Personne d'autre ne le voit.</p>
      <div className="goal-grid">{preset.map(([k, l]) => (
        <button type="button" key={k} className={'goal-opt' + (custom === '' && v === k ? ' on' : '')} onClick={() => { setV(k); setCustom('') }}><b>{k}</b><small>séances / mois</small><span>{l}</span></button>
      ))}</div>
      <input inputMode="numeric" placeholder="Autre nombre…" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 2))} />
      <button className="btn pink" disabled={!ok} onClick={() => onSave(n)}>ENREGISTRER MON OBJECTIF</button>
      {value ? <button className="link goal-clear" onClick={onClear}>Retirer mon objectif</button> : null}
    </>
  )
}
