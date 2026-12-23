import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import { setGuard } from './nav'
import { supabase } from './supabase'
import { actorsOf } from './tmdb'
import CinemaPicker from './CinemaPicker'
import { todayLocal, parseDay } from './utils'

const TMDB = 'https://api.themoviedb.org/3'
const KEY = import.meta.env.VITE_TMDB_KEY
const LANGS = ['VF', 'VO']
const TYPES = ['Normale', '3D', 'IMAX', 'Dolby Cinema', '4DX', 'ScreenX', 'ICE', 'Autre']
const WHO = ['Seul', 'Amis', 'Couple', 'Famille', 'Autre']
const today = todayLocal

const Chips = ({ items, value, onChange }) => (
  <div className="chips">{items.map((i) => (
    <button type="button" key={i} className={'chip' + (value === i ? ' on' : '')} aria-pressed={value === i} onClick={() => onChange(value === i ? null : i)}>{i}</button>
  ))}</div>
)

export default function AddScreening({ onClose, initial }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [sState, setSState] = useState('') // recherche de film : '' | 'vide' | 'erreur' | 'fiche'
  const [retry, setRetry] = useState(0)
  const [film, setFilm] = useState(initial ? { tmdb_id: initial.tmdb_id, title: initial.title, poster_path: initial.poster_path, release_year: initial.release_year, runtime: initial.runtime, genres: initial.genres || [], directors: initial.directors || [], countries: initial.countries || [], original_language: initial.original_language, actors: initial.actors, vote_average: initial.vote_average, vote_count: initial.vote_count } : null)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [ask, setAsk] = useState(false)
  const leaving = useRef(false)
  const askRef = useRef(false)
  askRef.current = ask
  const [subs, setSubs] = useState([])
  const [f, setF] = useState(initial ? { seen_on: initial.seen_on, seen_time: (initial.seen_time || '20:00').slice(0, 5), cinema_id: initial.cinema_id || '', language: initial.language, format: initial.format || 'Normale', subscription_id: initial.subscription_id || '', price_paid: initial.price_paid ? String(initial.price_paid) : '', with_who: initial.with_who, rating: initial.rating, notes: initial.notes || '' } : { seen_on: today(), seen_time: '20:00', cinema_id: '', language: null, format: 'Normale', subscription_id: '', price_paid: '', with_who: null, rating: null, notes: '' })
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const [newSub, setNewSub] = useState(null)
  const snap = () => JSON.stringify([film?.tmdb_id, f.notes, f.with_who, f.rating]) // les réglages préremplis (cinéma, tarif…) ne comptent pas
  const base = useRef(null)
  if (base.current === null) base.current = snap()
  const dirty = !leaving.current && (q.trim() !== '' || snap() !== base.current)
  const dirtyRef = useRef(false)
  dirtyRef.current = dirty
  useEffect(() => { // « retour » du navigateur : on demande confirmation si des données sont saisies
    setGuard(() => {
      if (askRef.current) { setAsk(false); return true }
      if (dirtyRef.current && !leaving.current) { setAsk(true); return true }
      return false
    })
    return () => setGuard(null)
  }, [])
  const createSub = async () => {
    const price = +String(newSub.price).replace(',', '.')
    if (!newSub.name.trim() || newSub.price === '' || !(price >= 0)) { setNewSub({ ...newSub, err: 'Indique le nom et le tarif.' }); return }
    if (!newSub.start_date) { setNewSub({ ...newSub, err: 'Indique depuis quand tu as cet abonnement.' }); return }
    const { data, error } = await supabase.from('subscriptions').insert({ name: newSub.name.trim(), price, period: newSub.period, start_date: newSub.start_date }).select('id,name,start_date,end_date').single()
    if (error) { setNewSub({ ...newSub, err: "Impossible d’enregistrer l’abonnement pour le moment." }); return }
    setSubs((x) => [...x, data]); set('subscription_id', data.id); setNewSub(null)
  }

  useEffect(() => {
    (async () => {
      const { data: sb } = await supabase.from('subscriptions').select('id,name,start_date,end_date').order('name')
      setSubs(sb || [])
      if (initial) return
      const { data: last } = await supabase.from('screenings').select('cinema_id,language,format,subscription_id,price_paid').order('created_at', { ascending: false }).limit(1)
      const t = today(), active = (sb || []).filter((x) => x.start_date <= t && (!x.end_date || x.end_date >= t))
      // abonnement : celui de la dernière séance s’il est encore actif, sinon le seul abonnement actif
      const sub = active.find((x) => x.id === last?.[0]?.subscription_id)?.id || (active.length === 1 ? active[0].id : '')
      if (last?.[0]) setF((p) => ({ ...p, cinema_id: last[0].cinema_id || '', language: last[0].language, format: last[0].format || 'Normale', subscription_id: sub, price_paid: !sub && !last[0].subscription_id && +last[0].price_paid > 0 ? String(last[0].price_paid) : '' }))
      else if (sub) setF((p) => ({ ...p, subscription_id: sub }))
      const { data: u } = await supabase.auth.getUser()
      const fav = u.user?.user_metadata?.favorite_cinema_id
      if (fav) setF((p) => ({ ...p, cinema_id: fav }))
    })()
  }, [])

  useEffect(() => {
    setSState('')
    if (q.trim().length < 2) { setResults([]); return }
    let old = false // une réponse arrivée après une nouvelle frappe est ignorée
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`${TMDB}/search/movie?api_key=${KEY}&language=fr-FR&query=${encodeURIComponent(q.trim())}`)
        if (!r.ok) throw new Error(`TMDB ${r.status}`)
        const list = ((await r.json()).results || []).slice(0, 6)
        if (old) return
        setResults(list); setSState(list.length ? '' : 'vide')
      } catch (e) { console.error(e); if (!old) { setResults([]); setSState('erreur') } }
    }, 300)
    return () => { old = true; clearTimeout(t) }
  }, [q, retry])

  const pick = async (m) => {
    setSState('')
    let d
    try {
      const r = await fetch(`${TMDB}/movie/${m.id}?api_key=${KEY}&language=fr-FR&append_to_response=credits`)
      if (!r.ok) throw new Error(`TMDB ${r.status}`)
      d = await r.json()
    } catch (e) { console.error(e); setSState('fiche'); return }
    setFilm({ tmdb_id: d.id, title: d.title, poster_path: d.poster_path, release_year: +(d.release_date || '').slice(0, 4) || null, runtime: d.runtime || null, genres: (d.genres || []).map((g) => g.name), directors: (d.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name), countries: (d.production_countries || []).map((c) => c.iso_3166_1), original_language: d.original_language || null, actors: actorsOf(d.credits), vote_average: d.vote_average ?? null, vote_count: d.vote_count ?? null })
    setResults([]); setQ('')
  }
  const save = async () => {
    if (!film || !f.cinema_id) { setErr('Choisis un film et un cinéma.'); return }
    if (saving) return
    setErr(''); setSaving(true)
    const row = { ...film, ...f, price_paid: +f.price_paid || 0, notes: f.notes || null, subscription_id: f.subscription_id || null }
    const { error } = initial ? await supabase.from('screenings').update(row).eq('id', initial.id) : await supabase.from('screenings').insert(row)
    if (error) { console.error(error); setErr("Impossible d’enregistrer la séance. Vérifie ta connexion puis réessaie."); setSaving(false); return }
    leaving.current = true
    onClose(true)
  }
  const leave = () => { leaving.current = true; setAsk(false); onClose(false) }
  const early = subs.find((x) => x.id === f.subscription_id && f.seen_on && x.start_date.slice(0, 7) > f.seen_on.slice(0, 7)) // séance d’un mois antérieur à l’abonnement
  const tryLeave = () => { if (dirty) setAsk(true); else leave() }

  return (
    <div className="page form">
      <header><h1>{initial ? 'MODIFIER LA SÉANCE' : 'NOUVELLE SÉANCE'}</h1><button className="pill" onClick={tryLeave}>Annuler</button></header>
      {film ? (
        <div className="row">
          {film.poster_path ? <img src={`https://image.tmdb.org/t/p/w154${film.poster_path}`} alt="" /> : <div className="ph" />}
          <div className="info"><b>{film.title}</b><small>{film.release_year} · {film.runtime} min · {film.genres.join(', ')}</small>
            <button className="link" onClick={() => setFilm(null)}>Changer de film</button></div>
        </div>
      ) : (
        <div><label className="lbl" htmlFor="f-film">FILM</label><input id="f-film" autoComplete="off" placeholder="Rechercher un film…" value={q} onChange={(e) => setQ(e.target.value)} />
          {results.map((m) => <button key={m.id} className="res" onClick={() => pick(m)}>{m.title} <small>{(m.release_date || '').slice(0, 4)}</small></button>)}
          {sState === 'vide' && <p className="small left" role="status">Aucun film trouvé. Vérifie l’orthographe ou essaie le titre original.</p>}
          {sState === 'erreur' && <p className="err" role="alert">La recherche n’a pas fonctionné. Vérifie ta connexion. <button type="button" className="link" onClick={() => setRetry((n) => n + 1)}>Réessayer</button></p>}
          {sState === 'fiche' && <p className="err" role="alert">Impossible de charger ce film. Vérifie ta connexion, puis touche-le à nouveau.</p>}</div>
      )}
      <h2>QUAND ET OÙ</h2>
      <div className="two">
        <div><label className="lbl" htmlFor="f-date">DATE</label><input id="f-date" type="date" min="2026-01-01" max={today()} value={f.seen_on} onChange={(e) => set('seen_on', e.target.value)} /></div>
        <div><label className="lbl" htmlFor="f-time">HEURE</label><input id="f-time" type="time" value={f.seen_time} onChange={(e) => set('seen_time', e.target.value)} /></div>
      </div>
      <CinemaPicker value={f.cinema_id} onChange={(id) => set('cinema_id', id)} />
      <h2>LANGUE</h2><Chips items={LANGS} value={f.language} onChange={(v) => set('language', v)} />
      <h2>TYPE DE SÉANCE</h2><Chips items={TYPES} value={f.format} onChange={(v) => set('format', v)} />
      <h2>OFFRE / ABONNEMENT</h2>
      <select aria-label="Offre ou abonnement" value={f.subscription_id} onChange={(e) => set('subscription_id', e.target.value)}><option value="">Aucune</option>{subs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      {!newSub && <button type="button" className="link" onClick={() => setNewSub({ name: '', price: '', period: 'mois', start_date: f.seen_on && f.seen_on < today() ? f.seen_on : today() })}>+ Ajouter un abonnement</button>}
      {newSub && <div className="inline-sub">
        <label className="lbl" htmlFor="n-name">NOM DE L’ABONNEMENT</label><input id="n-name" placeholder="Ex. : ma carte illimitée" value={newSub.name} onChange={(e) => setNewSub({ ...newSub, name: e.target.value, err: '' })} />
        <div className="two"><div><label className="lbl" htmlFor="n-price">TARIF (€)</label><input id="n-price" inputMode="decimal" placeholder="0,00" value={newSub.price} onChange={(e) => setNewSub({ ...newSub, price: e.target.value, err: '' })} /></div>
          <div><label className="lbl" htmlFor="n-period">PÉRIODE</label><select id="n-period" value={newSub.period} onChange={(e) => setNewSub({ ...newSub, period: e.target.value })}><option value="mois">par mois</option><option value="an">par an</option></select></div></div>
        <label className="lbl" htmlFor="n-start">DEPUIS QUAND ?</label><input id="n-start" type="date" max={today()} value={newSub.start_date} onChange={(e) => setNewSub({ ...newSub, start_date: e.target.value, err: '' })} />
        <p className="small left">Son coût est compté dans tes stats à partir de ce mois-là.</p>
        {newSub.err && <p className="err" role="alert">{newSub.err}</p>}
        <div className="two"><button type="button" className="btn out" onClick={() => setNewSub(null)}>Annuler</button><button type="button" className="btn pink" onClick={createSub}>Ajouter</button></div>
      </div>}
      {early && <p className="small left" role="status">Cet abonnement commence le {parseDay(early.start_date).toLocaleDateString('fr-FR')} dans l’appli. Si tu l’avais déjà pour cette séance, change sa date de début dans Mon compte, Abonnements.</p>}
      <h2>PRIX PAYÉ (€), SUPPLÉMENT COMPRIS</h2><input aria-label="Prix payé en euros" inputMode="decimal" placeholder="0,00" value={f.price_paid} onChange={(e) => set('price_paid', e.target.value.replace(',', '.'))} />
      {f.subscription_id && <p className="small left">Séance incluse dans ton abonnement ? Laisse vide. Sinon, indique seulement le supplément payé.</p>}
      <h2>AVEC QUI</h2><Chips items={WHO} value={f.with_who} onChange={(v) => set('with_who', v)} />
      <h2>TON RETOUR</h2>
      <div className="chips">{[1,2,3,4,5,6,7,8,9,10].map((n) => <button type="button" key={n} aria-label={`Note ${n} sur 10`} aria-pressed={f.rating === n} className={'dot' + (f.rating === n ? ' on' : '')} onClick={() => set('rating', f.rating === n ? null : n)}>{n}</button>)}</div>
      <textarea aria-label="Ton avis" rows="3" placeholder="Ton avis, une réplique, une émotion…" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
      {err && <p className="err box" role="alert">{err}</p>}
      <button className="btn pink" onClick={save} disabled={saving}>{saving ? 'ENREGISTREMENT…' : 'ENREGISTRER LA SÉANCE'}</button>
      {ask && (
        <Modal title="QUITTER SANS ENREGISTRER ?" onClose={() => setAsk(false)} noHistory>
          <p className="lg">Ce que tu as saisi pour cette séance sera perdu.</p>
          <div className="two"><button type="button" className="btn pink" onClick={() => setAsk(false)}>CONTINUER</button><button type="button" className="btn danger" onClick={leave}>Quitter</button></div>
        </Modal>
      )}
    </div>
  )
}
