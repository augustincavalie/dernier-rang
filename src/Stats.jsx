import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Modal from './Modal'
import { makeStory, shareStory } from './storyImage'
import { actorsOf } from './tmdb'
import { RecapCard } from './Recap'
import Loading from './Loading'
import { parseDay, eur } from './utils'

const first = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
const fmt = eur
const region = new Intl.DisplayNames(['fr'], { type: 'region' })
const country = (c) => { try { return region.of(c) } catch { return c } }
const slot = (t) => { const h = +(t || '20:00').slice(0, 2); return h >= 23 || h < 5 ? 'Nuit' : h < 12 ? 'Matin' : h < 18 ? 'Après-midi' : 'Soir' }
const rank = (rows, get) => { const c = {}; rows.forEach((r) => [...new Set(get(r))].forEach((x) => { c[x] = (c[x] || 0) + 1 })); return Object.entries(c).sort((a, b) => b[1] - a[1]) }
const top = (list) => list[0]?.[0] || '—'

const Bars = ({ items, total, limit, color }) => (
  <div className="bars-h">{items.slice(0, limit || 99).map(([k, v]) => (
    <div className="bh" key={k}><span>{k}</span><div><i style={{ width: `${(v / total) * 100}%`, background: color }} /></div><em>{Math.round((v / total) * 100)} %</em></div>
  ))}</div>
)
const Actors = ({ items, cnt }) => {
  const [more, setMore] = useState(false)
  if (!items.length) return <p className="empty">Aucun acteur ne revient dans plusieurs de tes films pour l’instant.</p>
  const shown = more ? items.slice(0, 50) : items.slice(0, 10)
  return <><List items={shown.map(([k, v]) => [k, `${v} films`])} />
    {items.length > 10 && !more && <button className="link" onClick={() => setMore(true)}>Voir plus</button>}
    <small className="small">Seuls les acteurs vus dans au moins 2 films de la période sont comptés.</small></>
}
const List = ({ items }) => <div>{items.map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{v}</b></div>)}</div>

const tried = new Set() // films déjà tentés pendant cette session
export default function Stats({ onAdd, onRecap }) {
  const [all, setAll] = useState(null)
  const [loadErr, setLoadErr] = useState(false)
  const [tick, setTick] = useState(0)
  const [subs, setSubs] = useState([])
  const [open, setOpen] = useState(null)
  const [m, setM] = useState(first(new Date()))
  const [mode, setMode] = useState('mois')
  const [busy, setBusy] = useState(false)
  const [storyErr, setStoryErr] = useState('')
  useEffect(() => {
    supabase.from('screenings').select('*, cinemas(name)').then(async ({ data, error }) => {
      if (error) { console.error(error); setLoadErr(true); return }
      setLoadErr(false)
      const rows = data || []
      setAll(rows)
      const missing = rows.filter((r) => (!r.original_language || r.actors == null || r.vote_count == null) && r.tmdb_id && !tried.has(r.id)).slice(0, 40)
      missing.forEach((r) => tried.add(r.id)) // un film introuvable chez TMDB n’est pas redemandé à chaque visite
      const enrich = async (r) => {
        try {
          const d = await (await fetch(`https://api.themoviedb.org/3/movie/${r.tmdb_id}?api_key=${import.meta.env.VITE_TMDB_KEY}&language=fr-FR&append_to_response=credits`)).json()
          const upd = { directors: (d.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name), countries: (d.production_countries || []).map((c) => c.iso_3166_1), original_language: d.original_language || 'xx', actors: actorsOf(d.credits), vote_average: d.vote_average ?? null, vote_count: d.vote_count ?? null }
          await supabase.from('screenings').update(upd).eq('id', r.id)
          Object.assign(r, upd)
        } catch (e) { console.error(e) }
      }
      const queue = [...missing] // 4 films à la fois au lieu d’un par un
      await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => { while (queue.length) await enrich(queue.shift()) }))
      if (missing.length) setAll([...rows])
    })
    supabase.from('subscriptions').select('*').then(({ data }) => setSubs(data || []))
  }, [tick])
  if (!all) return <Loading error={loadErr} onRetry={() => { setLoadErr(false); setTick((t) => t + 1) }} />
  const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
  const total = mode === 'total'
  const rows = total ? all : all.filter((r) => r.seen_on.startsWith(key))
  const n = rows.length
  const mEnd = new Date(m.getFullYear(), m.getMonth() + 1, 0)
  const now = new Date()
  const monthsOf = (s) => {
    if (!total) return parseDay(s.start_date) <= mEnd && (!s.end_date || parseDay(s.end_date) >= m) ? 1 : 0
    const a = parseDay(s.start_date), e = s.end_date && parseDay(s.end_date) < now ? parseDay(s.end_date) : now
    return a > e ? 0 : (e.getFullYear() - a.getFullYear()) * 12 + (e.getMonth() - a.getMonth()) + 1
  }
  const act = subs.filter((s) => monthsOf(s) > 0)
  const subCost = act.reduce((t, s) => t + (s.period === 'an' ? Number(s.price) / 12 : Number(s.price)) * monthsOf(s), 0)
  const tickets = rows.reduce((s, r) => s + Number(r.price_paid || 0), 0)
  const spent = subCost + tickets
  const hours = rows.reduce((s, r) => s + (r.runtime || 0), 0) / 60
  const rated = rows.filter((r) => r.rating)
  const avg = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : null
  const withRt = rows.filter((r) => r.runtime)
  const f1 = (x) => x.toFixed(1).replace('.', ',')
  const cmp = rated.filter((r) => r.vote_count >= 50 && r.vote_average > 0)
  const myAvg = cmp.length ? cmp.reduce((s, r) => s + r.rating, 0) / cmp.length : 0
  const pubAvg = cmp.length ? cmp.reduce((s, r) => s + Number(r.vote_average), 0) / cmp.length : 0
  const gap = myAvg - pubAvg
  const byGap = [...cmp].map((r) => ({ title: r.title, me: r.rating, pub: Number(r.vote_average), d: r.rating - Number(r.vote_average) })).sort((a, b) => b.d - a.d)
  const loves = byGap.filter((x) => x.d > 0).slice(0, 2)
  const letdown = byGap.length ? byGap[byGap.length - 1] : null
  const genres = rank(rows, (r) => r.genres || [])
  const cinemas = rank(rows, (r) => [r.cinemas?.name || 'Non précisé'])
  const dirs = rank(rows, (r) => r.directors || [])
  const actors = rank(rows, (r) => r.actors || []).filter(([, v]) => v > 1)
  const countries = rank(rows, (r) => (r.countries || []).map(country))
  const formats = rank(rows, (r) => [r.format || 'Normale'])
  const langs = rank(rows, (r) => [r.language || 'Non précisé'])
  const slots = rank(rows, (r) => [slot(r.seen_time)])
  const who = rank(rows, (r) => [r.with_who || 'Non précisé'])
  const days = [0, 0, 0, 0, 0, 0, 0]
  rows.forEach((r) => { const [y, mo, d] = r.seen_on.split('-').map(Number); days[(new Date(y, mo - 1, d).getDay() + 6) % 7]++ })
  const max = Math.max(1, ...days)
  const isNow = first(new Date()).getTime() === m.getTime()
  const go = (d) => setM(new Date(m.getFullYear(), m.getMonth() + d, 1))
  const hm = (mins) => `${Math.floor(mins / 60)} h ${String(Math.round(mins % 60)).padStart(2, '0')}`
  const createStory = async () => {
    setBusy(true); setStoryErr('')
    try {
      const blob = await makeStory({
        monthLabel: m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }), n,
        hoursText: hm(hours * 60), spent: fmt(spent), perSession: fmt(spent / n),
        avg: avg ? avg.toFixed(1).replace('.', ',') + ' / 10' : '—',
        avgRuntime: withRt.length ? hm(withRt.reduce((s, r) => s + r.runtime, 0) / withRt.length) : '—',
        topCinema: top(cinemas), topCountry: top(countries), topDirector: top(dirs), topActor: top(actors),
        genres: genres.map(([g, v]) => [g, Math.round((v / n) * 100)]), days,
      })
      await shareStory(blob, `dernier-rang-${key}.png`)
    } catch (e) { console.error(e); setStoryErr("Impossible de créer l’image pour le moment. Réessaie dans un instant.") }
    setBusy(false)
  }
  const cnt = (v) => `${v} séance${v > 1 ? 's' : ''}`

  const cap = (label, value, title, body, sub) => <button key={label} className="card cap" onClick={() => setOpen({ title, body })}><small>{label}</small><b>{value}</b>{sub && <em className="cap-sub">{sub}</em>}</button>
  const panel = (title, list, color, bodyExtra) => {
    const show = () => setOpen({ title, body: <><Bars items={list} total={n} color={color} /><h2>EN NOMBRE DE SÉANCES</h2><List items={list.map(([k, v]) => [k, cnt(v)])} />{bodyExtra}</> })
    return (
      <div className="card tap" role="button" tabIndex={0} onClick={show} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show() } }}>
        <b className="ct">{title}</b>{list.length ? <Bars items={list} total={n} limit={5} color={color} /> : <small>Pas de données.</small>}
      </div>
    )
  }

  const spentBody = (
    <><List items={[['Abonnements (répartis)', fmt(subCost)], ['Billets et suppléments', fmt(tickets)], [total ? 'Total' : 'Total du mois', fmt(spent)], ...(n ? [['Coût par séance', fmt(spent / n)]] : [])]} />
      {act.length > 0 && <><h2>{total ? 'ABONNEMENTS' : 'ABONNEMENTS ACTIFS'}</h2><List items={act.map((s) => [s.name, `${Number(s.price).toFixed(2).replace('.', ',')} € / ${s.period === 'an' ? 'an' : 'mois'}`])} /></>}</>
  )
  const noteBody = rated.length ? (
    <><Bars items={Array.from({ length: 10 }, (_, i) => [String(i + 1), rated.filter((r) => r.rating === i + 1).length]).filter(([, v]) => v > 0)} total={rated.length} color="var(--mg)" />
      <h2>TOI VS LE PUBLIC</h2>
      {cmp.length ? <>
        <div className="vs-grid"><div className="card"><small>TA MOYENNE</small><b className="vs-me">{f1(myAvg)}<em> / 10</em></b></div><div className="card"><small>MOYENNE DU PUBLIC</small><b className="vs-pub">{f1(pubAvg)}<em> / 10</em></b></div></div>
        <p className="vs-say">{Math.abs(gap) < 0.15 ? 'Tu notes presque comme le public sur les mêmes films.' : `Tu notes ${f1(Math.abs(gap))} point${Math.abs(gap) >= 1.95 ? 's' : ''} ${gap > 0 ? 'plus généreusement' : 'plus sévèrement'} que le public sur les mêmes films.`}</p>
        {loves.length > 0 && <><small className="vs-h">TON COUP DE CŒUR CONTRE LE PUBLIC</small><List items={loves.map((x) => [x.title, `toi ${x.me} · public ${f1(x.pub)}`])} /></>}
        {letdown && letdown.d < 0 && <><small className="vs-h">TA PLUS GROSSE DÉCEPTION</small><List items={[[letdown.title, `toi ${letdown.me} · public ${f1(letdown.pub)}`]]} /></>}
      </> : <p className="empty">{total ? 'Pas assez de données pour comparer.' : 'Pas assez de données pour comparer ce mois-ci.'}</p>}
      <h2>MOYENNE PAR GENRE</h2>
      <List items={genres.map(([g]) => { const rs = rated.filter((r) => (r.genres || []).includes(g)); return rs.length ? [g, (rs.reduce((s, r) => s + r.rating, 0) / rs.length).toFixed(1).replace('.', ',') + ' / 10'] : null }).filter(Boolean)} /></>
  ) : <p className="empty">Aucune note ce mois-ci.</p>

  return (
    <div className="page">
      <header><h1>MES STATS</h1>
        {!total && <div className="pill nav-m"><button onClick={() => go(-1)} aria-label="Mois précédent">‹</button>{m.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}<button disabled={isNow} onClick={() => go(1)} aria-label="Mois suivant">›</button></div>}</header>
      <div className="chips seg"><button className={'chip' + (!total ? ' on' : '')} aria-pressed={!total} onClick={() => setMode('mois')}>Mois</button><button className={'chip' + (total ? ' on' : '')} aria-pressed={total} onClick={() => setMode('total')}>Total</button></div>
      {all.length > 0 && <div className="hero"><span className="big">{n}</span><div><b>séance{n > 1 ? 's' : ''}</b><small>{hours.toFixed(1).replace('.', ',')} h en salle</small></div></div>}
      {!total && !isNow && n > 0 && <button className="btn pink" onClick={createStory} disabled={busy}>{busy ? 'CRÉATION…' : 'PARTAGER MON MOIS EN STORY'}</button>}
      {storyErr && <p className="err" role="alert">{storyErr}</p>}
      {all.length === 0 ? (
        <div className="ex-wrap">
          <div className="ex-cta"><p>Voici à quoi ressembleront tes stats. Ajoute ta première séance pour voir les tiennes.</p>
            {onAdd && <button className="btn pink" onClick={onAdd}>AJOUTER UNE SÉANCE</button>}</div>
          <div className="ex-demo" aria-hidden="true"><span className="ex-tag">EXEMPLE</span>
            <div className="hero"><span className="big">6</span><div><b>séances</b><small>11,5 h en salle</small></div></div>
            <div className="grid">
              {[['DÉPENSÉ', '54,00 €'], ['COÛT / SÉANCE', '9,00 €'], ['NOTE MOYENNE', '7,8 / 10'], ['DURÉE MOYENNE', '112 min'], ['SALLE N°1', 'Ton cinéma'], ['RÉALISATEUR N°1', 'Ton préféré']].map(([k, v]) => <div className="card" key={k}><small>{k}</small><b>{v}</b></div>)}
            </div>
            <div className="card"><b className="ct">Genres</b>{[['Comédie', 45], ['Drame', 30], ['Action', 25]].map(([k, v]) => <div className="bh" key={k}><span>{k}</span><div><i style={{ width: v + '%', background: 'var(--cy)' }} /></div><em>{v} %</em></div>)}</div>
          </div>
        </div>
      ) : n === 0 ? <p className="empty">{total ? 'Aucune séance enregistrée.' : 'Aucune séance ce mois-ci.'}</p> : <>
        <div className="grid">
          {cap('DÉPENSÉ', fmt(spent), (total ? 'Dépenses totales' : 'Dépenses du mois'), spentBody)}
          {cap('COÛT / SÉANCE', fmt(spent / n), 'Coût par séance', spentBody)}
          {cap('NOTE MOYENNE', avg ? avg.toFixed(1).replace('.', ',') + ' / 10' : '—', 'Tes notes', noteBody, cmp.length ? `public : ${f1(pubAvg)}` : null)}
          {cap('DURÉE MOYENNE', withRt.length ? Math.round(withRt.reduce((s, r) => s + r.runtime, 0) / withRt.length) + ' min' : '—', 'Durée des films',
            <List items={[...withRt].sort((a, b) => b.runtime - a.runtime).slice(0, 5).map((r) => [r.title, `${r.runtime} min`])} />)}
          {cap('SALLE N°1', top(cinemas), 'Tes salles', <List items={cinemas.map(([k, v]) => [k, cnt(v)])} />)}
          {cap('RÉALISATEUR N°1', top(dirs), 'Tes réalisateurs', <List items={dirs.map(([k, v]) => [k, cnt(v)])} />)}
          {cap('ACTEUR N°1', top(actors), 'Tes acteurs', <Actors items={actors} cnt={cnt} />)}
          {cap('PAYS N°1', top(countries), 'Tes pays', <List items={countries.map(([k, v]) => [k, cnt(v)])} />)}
        </div>
        {panel('Genres', genres, 'var(--cy)')}
        <div className="card bars"><b className="ct">Séances par jour</b>
          <div className="cols" role="img" aria-label={'Séances par jour de la semaine : ' + ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'].map((d, i) => `${d} ${days[i]}`).join(', ')}>{'LMMJVSD'.split('').map((d, i) => <div key={i}><i style={{ height: `${(days[i] / max) * 100}px` }} /><small>{d}</small></div>)}</div></div>
        {panel('Créneaux', slots, 'var(--mg)')}
        {panel('Types de séance', formats, 'var(--cy)')}
        {panel('VF / VO', langs, 'var(--mg)')}
        {panel('Avec qui', who, 'var(--cy)')}
      </>}
      {onRecap && <RecapCard onOpen={onRecap} />}
      {open && <Modal title={open.title} onClose={() => setOpen(null)}>{open.body}</Modal>}
    </div>
  )
}
