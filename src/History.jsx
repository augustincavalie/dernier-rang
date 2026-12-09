import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const month = (d) => new Date(d).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

export default function History() {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    supabase.from('screenings').select('*, cinemas(name)').order('seen_on', { ascending: false }).then(({ data }) => setRows(data || []))
  }, [])
  if (!rows) return null
  const groups = rows.reduce((a, r) => { const k = month(r.seen_on); (a[k] = a[k] || []).push(r); return a }, {})
  return (
    <div className="page">
      <header><h1>MES SÉANCES</h1><button className="pill" onClick={() => supabase.auth.signOut()}>Déconnexion</button></header>
      {rows.length === 0 && <p className="empty">Aucune séance pour l'instant. Appuie sur + pour ajouter la première.</p>}
      {Object.entries(groups).map(([m, list]) => (
        <section key={m}><h2>{m.toUpperCase()}</h2>
          {list.map((r) => (
            <article className="row" key={r.id}>
              {r.poster_path ? <img src={`https://image.tmdb.org/t/p/w154${r.poster_path}`} alt="" /> : <div className="ph" />}
              <div className="info"><b>{r.title}</b>
                <small>{new Date(r.seen_on).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {r.seen_time?.slice(0, 5)} · {r.cinemas?.name}</small>
                <div className="tags">{[r.language, r.format, r.with_who].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</div></div>
              <div className={'note' + (r.rating ? '' : ' none')}>{r.rating || '—'}</div>
            </article>
          ))}
        </section>
      ))}
    </div>
  )
}
