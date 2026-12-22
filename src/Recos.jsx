import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { getRecos } from './reco'
import Modal from './Modal'

const img = (p) => `https://image.tmdb.org/t/p/w154${p}`
const date = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '')

export default function Recos({ onBack }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState(false)
  const [open, setOpen] = useState(null)
  useEffect(() => {
    (async () => {
      const { data: rows } = await supabase.from('screenings').select('id,tmdb_id,genres,rating,seen_on').order('seen_on', { ascending: false })
      try { setData(await getRecos(rows || [])) } catch (e) { console.error(e); setErr(true) }
    })()
  }, [])
  const item = (m, extra) => (
    <article className="row tap" key={m.id} role="button" tabIndex={0} onClick={() => setOpen(m)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(m) } }}>
      <img src={img(m.poster_path)} alt="" width="56" height="84" loading="lazy" />
      <div className="info"><b>{m.title}</b><small>{date(m.release_date)} · {m.genres.join(', ')}</small>
        {(extra || m.reason) && <div className="tags"><span className="hl">{extra || m.reason}</span></div>}</div>
    </article>
  )
  return (
    <div className="page">
      <header><h1>POUR TOI</h1>{onBack && <button className="pill" onClick={onBack}>Retour</button>}</header>
      {err && <p className="err" role="alert">Impossible de charger les films pour le moment. Réessaie dans un instant.</p>}
      {!data && !err && <p className="empty">Chargement…</p>}
      {data && <>
        {!data.known && <p className="empty">Pas encore assez de séances pour cerner tes goûts : voici les films populaires à l’affiche.</p>}
        <h2>À L’AFFICHE POUR TOI</h2>{data.picks.map((m) => item(m))}
        {data.side && <><h2>PAS DE CÔTÉ</h2>{item(data.side, `Un genre encore jamais vu : ${data.side.newGenre}`)}</>}
        {data.upcoming.length > 0 && <><h2>BIENTÔT AU CINÉMA</h2>{data.upcoming.map((m) => item(m))}</>}
        <p className="small">Mis à jour le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}. Données de films : TMDB.</p>
      </>}
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <div className="film"><img src={img(open.poster_path)} alt="" />
            <div><small>Sortie le {date(open.release_date)}</small><small>{open.genres.join(', ')}</small>
              {open.vote_average > 0 && <small>Note TMDB : {open.vote_average.toFixed(1).replace('.', ',')} / 10</small>}</div></div>
          <h2>SYNOPSIS</h2><p className="notes">{open.overview || 'Pas de synopsis disponible.'}</p>
        </Modal>
      )}
    </div>
  )
}
