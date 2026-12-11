import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Modal from './Modal'

const local = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const iso = (t) => `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`
const weekStart = (s) => { const t = local(s); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t }
function streak(rows, min) {
  const c = {}
  rows.forEach((r) => { const w = weekStart(r.seen_on); const k = iso(w); c[k] = c[k] ? { w, n: c[k].n + 1 } : { w, n: 1 } })
  const weeks = Object.values(c).filter((x) => x.n >= min).map((x) => x.w).sort((a, b) => a - b)
  let best = 0, run = 0, prev = null
  weeks.forEach((w) => { run = prev && Math.round((w - prev) / 86400000) === 7 ? run + 1 : 1; best = Math.max(best, run); prev = w })
  return best
}
const dayCount = (r) => { const d = {}; r.forEach((x) => { d[x.seen_on] = (d[x.seen_on] || 0) + 1 }); return Object.values(d).filter((n) => n >= 2).length }
const night = (r) => r.filter((x) => x.seen_time >= '23:00')
const old = (r) => r.filter((x) => x.release_year && x.release_year < 1980)
const uniq = (a) => [...new Set(a.filter(Boolean))]

const DEFS = [
  { e: '🎫', n: '10 séances', rule: 'Enregistrer 10 séances au cinéma.', goal: 10, val: (r) => r.length },
  { e: '🍿', n: '50 séances', rule: 'Enregistrer 50 séances au cinéma.', goal: 50, val: (r) => r.length },
  { e: '🏆', n: '100 séances', rule: 'Enregistrer 100 séances au cinéma.', goal: 100, val: (r) => r.length },
  { e: '🔥', n: 'Série 4 sem.', rule: "Aller au cinéma au moins une fois par semaine, 4 semaines d'affilée.", goal: 4, unit: 'semaines', val: (r) => streak(r, 1) },
  { e: '⚡', n: 'Série x2', rule: "Aller au cinéma au moins deux fois par semaine, 3 semaines d'affilée.", goal: 3, unit: 'semaines', val: (r) => streak(r, 2) },
  { e: '🎭', n: 'Touche-à-tout', rule: 'Voir des films de 5 genres différents.', goal: 5, val: (r) => uniq(r.flatMap((x) => x.genres || [])).length, proof: (r) => uniq(r.flatMap((x) => x.genres || [])) },
  { e: '🧭', n: 'Explorateur', rule: 'Aller dans 3 cinémas différents.', goal: 3, val: (r) => uniq(r.map((x) => x.cinema_id)).length, proof: (r) => uniq(r.map((x) => x.cinemas?.name)) },
  { e: '🌙', n: 'Noctambule', rule: 'Voir un film à une séance qui commence à 23 h ou plus tard.', goal: 1, val: (r) => night(r).length, proof: (r) => night(r).map((x) => x.title) },
  { e: '🎬', n: 'Double séance', rule: 'Enchaîner deux séances le même jour.', goal: 1, val: dayCount },
  { e: '🎩', n: 'Classique', rule: 'Voir en salle un film sorti avant 1980.', goal: 1, val: (r) => old(r).length, proof: (r) => old(r).map((x) => `${x.title} (${x.release_year})`) },
]

export default function Badges() {
  const [rows, setRows] = useState(null)
  const [open, setOpen] = useState(null)
  useEffect(() => { supabase.from('screenings').select('*, cinemas(name)').then(({ data }) => setRows(data || [])) }, [])
  if (!rows) return null
  const sorted = [...rows].sort((a, b) => (a.seen_on + (a.seen_time || '')).localeCompare(b.seen_on + (b.seen_time || '')))
  const list = DEFS.map((d) => {
    const v = d.val(sorted), on = v >= d.goal
    let since = null
    if (on) for (let i = 1; i <= sorted.length; i++) if (d.val(sorted.slice(0, i)) >= d.goal) { since = sorted[i - 1].seen_on; break }
    return { ...d, v, on, since }
  })
  return (
    <div className="page">
      <header><h1>BADGES</h1><span className="pill">{list.filter((b) => b.on).length} / {list.length}</span></header>
      <div className="badges">
        {list.map((b) => (
          <button key={b.n} className={'badge' + (b.on ? ' on' : '')} onClick={() => setOpen(b)}>
            <span className="emo">{b.e}</span><b>{b.n}</b><small>{b.on ? 'Débloqué' : `${Math.min(b.v, b.goal)} / ${b.goal}`}</small>
          </button>
        ))}
      </div>
      {open && (
        <Modal title={open.n} onClose={() => setOpen(null)}>
          <div className="bd">
            <span className={'emo big' + (open.on ? '' : ' off')}>{open.e}</span>
            <p className="rule">{open.rule}</p>
            <div className="prog"><i style={{ width: `${Math.min(100, (open.v / open.goal) * 100)}%` }} /></div>
            <p>{open.on ? `Débloqué le ${new Date(open.since).toLocaleDateString('fr-FR')}.` : `Progression : ${Math.min(open.v, open.goal)} / ${open.goal}${open.unit ? ' ' + open.unit : ''}. Il t'en manque ${open.goal - open.v}.`}</p>
            {open.on && open.proof && open.proof(sorted).length > 0 && <><h2>CE QUI L'A DÉCLENCHÉ</h2>{open.proof(sorted).slice(0, 6).map((p) => <div className="li" key={p}><span>{p}</span></div>)}</>}
          </div>
        </Modal>
      )}
    </div>
  )
}
