import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Modal from './Modal'
import Loading from './Loading'

const local = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const iso = (t) => `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`
const weekStart = (s) => { const t = local(s); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t }
const bday = (r) => {
  if (r.seen_time && r.seen_time < '05:00') { const d = local(r.seen_on); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  return r.seen_on
}
function currentStreak(rows, min) {
  const c = {}
  rows.forEach((r) => { const k = iso(weekStart(bday(r))); c[k] = (c[k] || 0) + 1 })
  const ok = (d) => (c[iso(d)] || 0) >= min
  const now = new Date()
  let w = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  w.setDate(w.getDate() - ((w.getDay() + 6) % 7))
  if (!ok(w)) { w = new Date(w); w.setDate(w.getDate() - 7); if (!ok(w)) return 0 }
  let n = 0
  while (ok(w)) { n++; w = new Date(w); w.setDate(w.getDate() - 7) }
  return n
}
function streak(rows, min) {
  const c = {}
  rows.forEach((r) => { const w = weekStart(bday(r)); const k = iso(w); c[k] = c[k] ? { w, n: c[k].n + 1 } : { w, n: 1 } })
  const weeks = Object.values(c).filter((x) => x.n >= min).map((x) => x.w).sort((a, b) => a - b)
  let best = 0, run = 0, prev = null
  weeks.forEach((w) => { run = prev && Math.round((w - prev) / 86400000) === 7 ? run + 1 : 1; best = Math.max(best, run); prev = w })
  return best
}
const uniq = (a) => [...new Set(a.filter(Boolean))]
const dayCounts = (r) => { const d = {}; r.forEach((x) => { const k = bday(x); d[k] = (d[k] || 0) + 1 }); return Object.values(d) }
const night = (r) => r.filter((x) => x.seen_time >= '23:00' || x.seen_time < '05:00')
const old = (r) => r.filter((x) => x.release_year && x.release_year < 1980)
const s = (n) => (n > 1 ? 's' : '')

export const FAMILIES = [
  { e: '🎫', n: 'Habitué', unit: 'séances', levels: [10, 50, 100], val: (r) => r.length, rule: (g) => `Enregistrer ${g} séances au cinéma.` },
  { e: '🔥', n: 'Assidu', unit: 'semaines', levels: [4, 12, 26], val: (r) => streak(r, 1), cur: (r) => currentStreak(r, 1), rule: (g) => `Aller au cinéma au moins une fois par semaine, ${g} semaines d'affilée.` },
  { e: '⚡', n: 'Double dose', unit: 'semaines', levels: [3, 8, 20], val: (r) => streak(r, 2), cur: (r) => currentStreak(r, 2), rule: (g) => `Aller au cinéma au moins deux fois par semaine, ${g} semaines d'affilée.` },
  { e: '🎭', n: 'Touche-à-tout', unit: 'genres', levels: [5, 10, 15], val: (r) => uniq(r.flatMap((x) => x.genres || [])).length, rule: (g) => `Voir des films de ${g} genres différents.`, proof: (r) => uniq(r.flatMap((x) => x.genres || [])) },
  { e: '🧭', n: 'Explorateur', unit: 'cinémas', levels: [3, 6, 10], val: (r) => uniq(r.map((x) => x.cinema_id)).length, rule: (g) => `Aller dans ${g} cinémas différents.`, proof: (r) => uniq(r.map((x) => x.cinemas?.name)) },
  { e: '🌙', n: 'Noctambule', unit: 'séances', levels: [1, 5, 15], val: (r) => night(r).length, rule: (g) => `Voir ${g} film${s(g)} à une séance qui commence entre 23 h et 5 h du matin.`, proof: (r) => night(r).map((x) => x.title) },
  { e: '🎬', n: 'Double séance', unit: 'jours', levels: [1, 3, 10], val: (r) => dayCounts(r).filter((n) => n >= 2).length, rule: (g) => `Enchaîner au moins deux séances le même jour, sur ${g} jour${s(g)} différent${s(g)}. Une séance entre minuit et 5 h compte pour la veille.` },
  { e: '🎩', n: 'Classique', unit: 'films', levels: [1, 5, 15], val: (r) => old(r).length, rule: (g) => `Voir en salle ${g} film${s(g)} sorti${s(g)} avant 1980.`, proof: (r) => old(r).map((x) => `${x.title} (${x.release_year})`) },
  { e: '🏃', n: 'Marathon', unit: '', levels: [1], val: (r) => dayCounts(r).filter((n) => n >= 3).length, rule: () => 'Enchaîner trois séances le même jour.' },
]
const TIERS = ['Bronze', 'Argent', 'Or']
const tierOf = (f, i) => (f.levels.length === 1 ? 2 : Math.min(i, 2))

export default function Badges() {
  const [rows, setRows] = useState(null)
  const [open, setOpen] = useState(null)
  const [loadErr, setLoadErr] = useState(false)
  const [tick, setTick] = useState(0)
  useEffect(() => { supabase.from('screenings').select('*, cinemas(name)').then(({ data, error }) => { if (error) { console.error(error); setLoadErr(true) } else { setLoadErr(false); setRows(data || []) } }) }, [tick])
  if (!rows) return <Loading error={loadErr} onRetry={() => { setLoadErr(false); setTick((t) => t + 1) }} />
  const sorted = [...rows].sort((a, b) => (a.seen_on + (a.seen_time || '')).localeCompare(b.seen_on + (b.seen_time || '')))
  const list = FAMILIES.map((f) => { const v = f.val(sorted); return { ...f, v, cur: f.cur ? f.cur(sorted) : null, reached: f.levels.filter((l) => v >= l).length } })
    .sort((a, b) => (b.reached > 0) - (a.reached > 0))
  const since = (f, l) => { for (let i = 1; i <= sorted.length; i++) if (f.val(sorted.slice(0, i)) >= l) return sorted[i - 1].seen_on; return null }
  const base = open ? (open.cur !== null ? open.cur : open.v) : 0
  return (
    <div className="page">
      <header><h1>BADGES</h1><span className="pill">{list.filter((f) => f.reached > 0).length} / {list.length}</span></header>
      {(() => {
        const cand = list.filter((f) => f.levels[f.reached] !== undefined).map((f) => ({ f, c: f.cur !== null ? f.cur : f.v, nx: f.levels[f.reached] }))
        if (!cand.length) return null
        const best = cand.sort((a, b) => b.c / b.nx - a.c / a.nx)[0]
        const left = best.nx - best.c, unit = best.f.unit && left < 2 ? best.f.unit.replace(/s$/, '') : best.f.unit
        return (
          <div className="next-badge"><small>PROCHAIN BADGE</small>
            <b>{best.f.e} {best.f.n}{best.f.levels.length > 1 ? ` · niveau ${best.f.reached + 1}` : ''}</b>
            <div className="prog"><i style={{ width: `${Math.min(100, (best.c / best.nx) * 100)}%` }} /></div>
            <small>{best.f.rule(best.nx)} Plus que {left}{unit ? ` ${unit}` : ''}.</small>
          </div>
        )
      })()}
      {list.map((f) => {
        const next = f.levels[f.reached]
        const t = tierOf(f, f.reached - 1)
        const cur = f.cur !== null ? f.cur : f.v
        return (
          <button key={f.n} className={'fam' + (f.reached ? ' on t' + t : '')} onClick={() => setOpen(f)}>
            <span className="ring"><span className="emo">{f.e}</span></span>
            <div className="fi">
              <b>{f.n}</b>
              <small>{f.reached ? (f.levels.length > 1 ? `Niveau ${f.reached} sur ${f.levels.length}` : 'Débloqué') : 'Pas encore débloqué'}</small>
              <div className="prog"><i style={{ width: `${next ? Math.min(100, (cur / next) * 100) : 100}%` }} /></div>
              <small>{next ? `${cur} / ${next} ${f.unit}${f.cur !== null ? ` · record ${f.v}` : ''}` : 'Niveau maximum atteint'}</small>
            </div>
            {f.levels.length > 1 && <div className="pips">{f.levels.map((l, i) => <i key={l} className={i < f.reached ? 'on' : ''} />)}</div>}
          </button>
        )
      })}
      {open && (
        <Modal title={open.n} onClose={() => setOpen(null)}>
          <div className="bd">
            <span className={'emo big' + (open.reached ? '' : ' off')}>{open.e}</span>
            {open.cur !== null && <p className="rule">Série en cours : {open.cur} semaine{s(open.cur)} · Record : {open.v} semaine{s(open.v)}</p>}
            {open.levels.map((l, i) => {
              const ok = open.v >= l, t = tierOf(open, i), d = ok ? since(open, l) : null
              return (
                <div key={l} className={'lv t' + t + (ok ? ' ok' : '')}>
                  <b>{open.levels.length > 1 ? `Niveau ${i + 1}` : 'Badge unique'}</b>
                  <span>{open.rule(l)}</span>
                  <small>{ok ? `Débloqué le ${local(d).toLocaleDateString('fr-FR')}` : `Progression : ${Math.min(base, l)} / ${l}. Il t'en manque ${l - base}.`}</small>
                </div>
              )
            })}
            {open.reached > 0 && open.proof && open.proof(sorted).length > 0 && <><h2>CE QUI L'A DÉCLENCHÉ</h2>{open.proof(sorted).slice(0, 6).map((p) => <div className="li" key={p}><span>{p}</span></div>)}</>}
          </div>
        </Modal>
      )}
    </div>
  )
}
