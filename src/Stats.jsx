import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const first = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
const fmt = (x) => x.toFixed(2).replace('.', ',') + ' €'

export default function Stats() {
  const [all, setAll] = useState(null)
  const [subs, setSubs] = useState([])
  const [m, setM] = useState(first(new Date()))
  useEffect(() => {
    supabase.from('screenings').select('*, cinemas(name)').then(({ data }) => setAll(data || []))
    supabase.from('subscriptions').select('*').then(({ data }) => setSubs(data || []))
  }, [])
  if (!all) return null
  const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
  const rows = all.filter((r) => r.seen_on.startsWith(key))
  const n = rows.length
  const hours = rows.reduce((s, r) => s + (r.runtime || 0), 0) / 60
  const mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 0)
  const subCost = subs.filter((s) => new Date(s.start_date) <= mEnd && (!s.end_date || new Date(s.end_date) >= m)).reduce((t, s) => t + (s.period === 'an' ? Number(s.price) / 12 : Number(s.price)), 0)
  const spent = subCost + rows.reduce((s, r) => s + Number(r.price_paid || 0), 0)
  const top = (get) => { const c = {}; rows.forEach((r) => get(r).forEach((x) => { c[x] = (c[x] || 0) + 1 })); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || '—' }
  const days = [0, 0, 0, 0, 0, 0, 0]
  rows.forEach((r) => { days[(new Date(r.seen_on).getDay() + 6) % 7]++ })
  const max = Math.max(1, ...days)
  const isNow = first(new Date()).getTime() === m.getTime()
  const go = (d) => setM(new Date(m.getFullYear(), m.getMonth() + d, 1))
  return (
    <div className="page">
      <header><h1>MES STATS</h1>
        <div className="pill nav-m"><button onClick={() => go(-1)}>‹</button>{m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}<button disabled={isNow} onClick={() => go(1)}>›</button></div></header>
      <div className="hero"><span className="big">{n}</span><div><b>séances</b><small>{hours.toFixed(1).replace('.', ',')} h en salle</small></div></div>
      <div className="grid">
        <div className="card"><small>DÉPENSÉ</small><b>{fmt(spent)}</b></div>
        <div className="card"><small>COÛT / SÉANCE</small><b>{n ? fmt(spent / n) : '—'}</b></div>
        <div className="card"><small>GENRE N°1</small><b>{top((r) => r.genres || [])}</b></div>
        <div className="card"><small>SALLE N°1</small><b>{top((r) => [r.cinemas?.name].filter(Boolean))}</b></div>
      </div>
      <div className="card bars"><b>Séances par jour</b>
        <div className="cols">{'LMMJVSD'.split('').map((d, i) => <div key={i}><i style={{ height: `${(days[i] / max) * 100}px` }} /><small>{d}</small></div>)}</div></div>
    </div>
  )
}
