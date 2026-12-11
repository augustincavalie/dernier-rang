import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const TMDB = 'https://api.themoviedb.org/3'
const KEY = import.meta.env.VITE_TMDB_KEY
const LANGS = ['VF', 'VO']
const TYPES = ['Normale', '3D', 'IMAX', 'Dolby Cinema', '4DX', 'ScreenX', 'ICE', 'Autre']
const WHO = ['Seul', 'Amis', 'Couple', 'Famille', 'Autre']
const today = () => new Date().toISOString().slice(0, 10)

const Chips = ({ items, value, onChange }) => (
  <div className="chips">{items.map((i) => (
    <button type="button" key={i} className={'chip' + (value === i ? ' on' : '')} onClick={() => onChange(value === i ? null : i)}>{i}</button>
  ))}</div>
)

export default function AddScreening({ onClose, initial }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [film, setFilm] = useState(initial ? { tmdb_id: initial.tmdb_id, title: initial.title, poster_path: initial.poster_path, release_year: initial.release_year, runtime: initial.runtime, genres: initial.genres || [], directors: initial.directors || [], countries: initial.countries || [], original_language: initial.original_language } : null)
  const [cinemas, setCinemas] = useState([])
  const [err, setErr] = useState('')
  const [subs, setSubs] = useState([])
  const [f, setF] = useState(initial ? { seen_on: initial.seen_on, seen_time: (initial.seen_time || '20:00').slice(0, 5), cinema_id: initial.cinema_id || '', language: initial.language, format: initial.format || 'Normale', subscription_id: initial.subscription_id || '', price_paid: initial.price_paid ? String(initial.price_paid) : '', with_who: initial.with_who, rating: initial.rating, notes: initial.notes || '' } : { seen_on: today(), seen_time: '20:00', cinema_id: '', language: null, format: 'Normale', subscription_id: '', price_paid: '', with_who: null, rating: null, notes: '' })
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))

  useEffect(() => {
    (async () => {
      const { data: c } = await supabase.from('cinemas').select('id,name').order('name')
      setCinemas(c || [])
      const { data: sb } = await supabase.from('subscriptions').select('id,name').order('name')
      setSubs(sb || [])
      if (initial) return
      const { data: last } = await supabase.from('screenings').select('cinema_id,language,format').order('created_at', { ascending: false }).limit(1)
      if (last?.[0]) setF((p) => ({ ...p, cinema_id: last[0].cinema_id || '', language: last[0].language, format: last[0].format || 'Normale' }))
      const { data: u } = await supabase.auth.getUser()
      const fav = u.user?.user_metadata?.favorite_cinema_id
      if (fav) setF((p) => ({ ...p, cinema_id: fav }))
    })()
  }, [])

  useEffect(() => {
    if (q.length < 2) { setResults([]); return }
    const t = setTimeout(async () => {
      const r = await fetch(`${TMDB}/search/movie?api_key=${KEY}&language=fr-FR&query=${encodeURIComponent(q)}`)
      const j = await r.json()
      setResults((j.results || []).slice(0, 6))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const pick = async (m) => {
    const d = await (await fetch(`${TMDB}/movie/${m.id}?api_key=${KEY}&language=fr-FR&append_to_response=credits`)).json()
    setFilm({ tmdb_id: d.id, title: d.title, poster_path: d.poster_path, release_year: +(d.release_date || '').slice(0, 4) || null, runtime: d.runtime || null, genres: (d.genres || []).map((g) => g.name), directors: (d.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name), countries: (d.production_countries || []).map((c) => c.iso_3166_1), original_language: d.original_language || null })
    setResults([]); setQ('')
  }
  const addCinema = async () => {
    const name = window.prompt('Nom du cinéma ?')
    if (!name) return
    const { data, error } = await supabase.from('cinemas').insert({ name }).select().single()
    if (!error) { setCinemas((c) => [...c, data]); set('cinema_id', data.id) }
  }
  const save = async () => {
    if (!film || !f.cinema_id) { setErr('Choisis un film et un cinéma.'); return }
    const row = { ...film, ...f, price_paid: +f.price_paid || 0, notes: f.notes || null, subscription_id: f.subscription_id || null }
    const { error } = initial ? await supabase.from('screenings').update(row).eq('id', initial.id) : await supabase.from('screenings').insert(row)
    error ? setErr(error.message) : onClose(true)
  }

  return (
    <div className="page form">
      <header><h1>{initial ? 'MODIFIER LA SÉANCE' : 'NOUVELLE SÉANCE'}</h1><button className="pill" onClick={() => onClose(false)}>Annuler</button></header>
      {film ? (
        <div className="row">
          {film.poster_path ? <img src={`https://image.tmdb.org/t/p/w154${film.poster_path}`} alt="" /> : <div className="ph" />}
          <div className="info"><b>{film.title}</b><small>{film.release_year} · {film.runtime} min · {film.genres.join(', ')}</small>
            <button className="link" onClick={() => setFilm(null)}>Changer de film</button></div>
        </div>
      ) : (
        <div><input placeholder="Rechercher un film…" value={q} onChange={(e) => setQ(e.target.value)} />
          {results.map((m) => <button key={m.id} className="res" onClick={() => pick(m)}>{m.title} <small>{(m.release_date || '').slice(0, 4)}</small></button>)}</div>
      )}
      <h2>QUAND ET OÙ</h2>
      <div className="two">
        <input type="date" min="2026-11-01" max={today()} value={f.seen_on} onChange={(e) => set('seen_on', e.target.value)} />
        <input type="time" value={f.seen_time} onChange={(e) => set('seen_time', e.target.value)} />
      </div>
      <div className="two">
        <select value={f.cinema_id} onChange={(e) => set('cinema_id', e.target.value)}>
          <option value="">Choisir le cinéma</option>{cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="pill" onClick={addCinema}>+ Salle</button>
      </div>
      <h2>LANGUE</h2><Chips items={LANGS} value={f.language} onChange={(v) => set('language', v)} />
      <h2>TYPE DE SÉANCE</h2><Chips items={TYPES} value={f.format} onChange={(v) => set('format', v)} />
      <h2>OFFRE / ABONNEMENT</h2>
      <select value={f.subscription_id} onChange={(e) => set('subscription_id', e.target.value)}><option value="">Aucune</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <h2>PRIX PAYÉ (€), SUPPLÉMENT COMPRIS</h2><input inputMode="decimal" placeholder="0,00" value={f.price_paid} onChange={(e) => set('price_paid', e.target.value.replace(',', '.'))} />
      <h2>AVEC QUI</h2><Chips items={WHO} value={f.with_who} onChange={(v) => set('with_who', v)} />
      <h2>TON RETOUR</h2>
      <div className="chips">{[1,2,3,4,5,6,7,8,9,10].map((n) => <button type="button" key={n} className={'dot' + (f.rating === n ? ' on' : '')} onClick={() => set('rating', f.rating === n ? null : n)}>{n}</button>)}</div>
      <textarea rows="3" placeholder="Ton avis, une réplique, une émotion…" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
      {err && <p className="err">{err}</p>}
      <button className="btn pink" onClick={save}>ENREGISTRER LA SÉANCE</button>
    </div>
  )
}
