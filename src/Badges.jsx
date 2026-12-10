import { useEffect, useState } from 'react'
import { supabase } from './supabase'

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

export default function Badges() {
  const [rows, setRows] = useState(null)
  useEffect(() => { supabase.from('screenings').select('*').then(({ data }) => setRows(data || [])) }, [])
  if (!rows) return null
  const days = {}; rows.forEach((r) => { days[r.seen_on] = (days[r.seen_on] || 0) + 1 })
  const list = [
    ['🎫', '10 séances', rows.length, 10], ['🍿', '50 séances', rows.length, 50], ['🏆', '100 séances', rows.length, 100],
    ['🔥', 'Série 4 sem.', streak(rows, 1), 4], ['⚡', 'Série x2', streak(rows, 2), 3],
    ['🎭', 'Touche-à-tout', new Set(rows.flatMap((r) => r.genres || [])).size, 5],
    ['🧭', 'Explorateur', new Set(rows.map((r) => r.cinema_id).filter(Boolean)).size, 3],
    ['🌙', 'Noctambule', rows.filter((r) => r.seen_time >= '23:00').length, 1],
    ['🎬', 'Double séance', Object.values(days).filter((n) => n >= 2).length, 1],
    ['🎩', 'Classique', rows.filter((r) => r.release_year && r.release_year < 1980).length, 1],
  ]
  const done = list.filter(([, , v, g]) => v >= g).length
  return (
    <div className="page">
      <header><h1>BADGES</h1><span className="pill">{done} / {list.length}</span></header>
      <div className="badges">
        {list.map(([e, n, v, g]) => {
          const on = v >= g
          return <div key={n} className={'badge' + (on ? ' on' : '')}><span className="emo">{e}</span><b>{n}</b><small>{on ? 'Débloqué' : `${Math.min(v, g)} / ${g}`}</small></div>
        })}
      </div>
    </div>
  )
}
