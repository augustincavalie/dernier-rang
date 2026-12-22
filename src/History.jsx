import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import Modal from './Modal'
import { getRecos } from './reco'
import Start from './Start'
import Confirm from './Confirm'
import Loading from './Loading'
import { parseDay } from './utils'

const month = (d) => parseDay(d).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
const region = new Intl.DisplayNames(['fr'], { type: 'region' })
const country = (c) => { try { return region.of(c) } catch { return c } }
const eur = (x) => Number(x || 0).toFixed(2).replace('.', ',') + ' €'

export default function History({ onAccount, onEdit, onReco, onAdd }) {
  const [startOn, setStartOn] = useState(false)
  const [rows, setRows] = useState(null)
  const [loadErr, setLoadErr] = useState(false)
  const [open, setOpen] = useState(null)
  const [recos, setRecos] = useState(null)
  const [swiped, setSwiped] = useState(null)
  const [drag, setDrag] = useState({ id: null, dx: 0 })
  const t = useRef(null)
  const load = () => supabase.from('screenings').select('*, cinemas(name), subscriptions(name)')
    .order('seen_on', { ascending: false }).order('seen_time', { ascending: false }).then(({ data, error }) => { if (error) { console.error(error); setLoadErr(true) } else { setLoadErr(false); setRows(data || []) } })
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (rows && rows[0] && Math.floor((Date.now() - parseDay(rows[0].seen_on)) / 86400000) >= 10) getRecos(rows).then(setRecos).catch(() => {})
  }, [rows])
  const [ask, setAsk] = useState(null)
  const [delBusy, setDelBusy] = useState(false)
  const [delErr, setDelErr] = useState('')
  const del = (r) => { setDelErr(''); setAsk(r) }
  const doDel = async () => {
    setDelBusy(true); setDelErr('')
    const { error } = await supabase.from('screenings').delete().eq('id', ask.id)
    setDelBusy(false)
    if (error) { console.error(error); setDelErr("La suppression n'a pas pu être faite. Vérifie ta connexion puis réessaie."); return }
    setAsk(null); setOpen(null); load()
  }
  const REVEAL = 110
  const ts = (e, r) => { const p = e.touches[0]; t.current = { x: p.clientX, y: p.clientY, base: swiped === r.id ? -REVEAL : 0, lock: null, moved: false, cur: swiped === r.id ? -REVEAL : 0 } }
  const tm = (e, r) => {
    const s = t.current; if (!s) return
    const p = e.touches[0], dx = p.clientX - s.x, dy = p.clientY - s.y
    if (!s.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) s.lock = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
    if (s.lock === 'h') { s.moved = true; s.cur = Math.max(-REVEAL - 30, Math.min(0, s.base + dx)); setDrag({ id: r.id, dx: s.cur }) }
  }
  const te = (r) => {
    const s = t.current; if (!s || s.lock !== 'h') return
    setSwiped(s.cur < -55 ? r.id : null); setDrag({ id: null, dx: 0 })
  }
  const tap = (r) => {
    if (t.current?.moved) { t.current.moved = false; return }
    if (swiped) { setSwiped(null); return }
    setOpen(r)
  }
  if (!rows) return <Loading error={loadErr} onRetry={() => { setLoadErr(false); load() }} />
  const groups = rows.reduce((a, r) => { const k = month(r.seen_on); (a[k] = a[k] || []).push(r); return a }, {})
  const days = rows[0] ? Math.floor((Date.now() - parseDay(rows[0].seen_on)) / 86400000) : 0
  const info = open ? [
    ['Date', parseDay(open.seen_on).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
    ['Heure', open.seen_time?.slice(0, 5)], ['Cinéma', open.cinemas?.name], ['Langue', open.language], ['Type de séance', open.format],
    ['Offre', open.subscriptions?.name], ['Prix payé', eur(open.price_paid)], ['Avec qui', open.with_who],
  ].filter(([, v]) => v) : []
  return (
    <div className="page">
      <header><h1>MES SÉANCES</h1></header>
      <Start hasScreening={rows.length > 0} onAdd={onAdd} onVisible={setStartOn} />
      {days >= 10 && (
        <button className="shortcut nudge-top" onClick={onReco}>
          <span className="sc-title">ÇA FAIT {days} JOURS SANS CINÉMA</span>
          <span className="sc-sub">Films à l'affiche qui te correspondent</span>
          {recos && <div className="posters">{recos.picks.slice(0, 3).map((m) => <img key={m.id} src={`https://image.tmdb.org/t/p/w154${m.poster_path}`} alt="" />)}</div>}
        </button>
      )}
      {rows.length === 0 && !startOn && (
        <div className="welcome">
          <div className="w-ico">🎟️</div>
          <h2>TON CARNET EST VIDE</h2>
          <p>Ajoute ta première séance avec le bouton +</p>
          <div className="w-arrow" aria-hidden="true">↓</div>
        </div>
      )}
      {Object.entries(groups).map(([m, list]) => (
        <section key={m}><h2>{m.toUpperCase()}</h2>
          {list.map((r) => (
            <div className="swipe" key={r.id}>
              <button className="swipe-del" tabIndex={swiped === r.id ? 0 : -1} aria-hidden={swiped === r.id ? undefined : true} onClick={() => { setSwiped(null); del(r) }}>Supprimer</button>
              <article className="row tap" role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(r) } }} style={{ transform: `translateX(${drag.id === r.id ? drag.dx : swiped === r.id ? -REVEAL : 0}px)`, transition: drag.id === r.id ? 'none' : 'transform .2s' }}
                onTouchStart={(e) => ts(e, r)} onTouchMove={(e) => tm(e, r)} onTouchEnd={() => te(r)} onClick={() => tap(r)}>
              {r.poster_path ? <img src={`https://image.tmdb.org/t/p/w154${r.poster_path}`} alt="" /> : <div className="ph" />}
              <div className="info"><b>{r.title}</b>
                <small>{parseDay(r.seen_on).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · {r.seen_time?.slice(0, 5)} · {r.cinemas?.name}</small>
                <div className="tags">{[r.language, r.format, r.with_who].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</div></div>
              <div className={'note' + (r.rating ? '' : ' none')}>{r.rating || '—'}</div>
              </article>
            </div>
          ))}
        </section>
      ))}
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <div className="film">
            {open.poster_path && <img src={`https://image.tmdb.org/t/p/w185${open.poster_path}`} alt="" />}
            <div>
              <small>{[open.release_year, open.runtime && `${open.runtime} min`, (open.genres || []).join(', ')].filter(Boolean).join(' · ')}</small>
              {open.directors?.length > 0 && <small>De {open.directors.join(', ')}</small>}
              {open.countries?.length > 0 && <small>{open.countries.map(country).join(', ')}</small>}
              {open.rating && <div className="bigrate"><b>{open.rating}</b> / 10</div>}
            </div>
          </div>
          <h2>TA SÉANCE</h2>
          {info.map(([k, v]) => <div className="li" key={k}><span>{k}</span><b>{v}</b></div>)}
          <h2>TES NOTES</h2>
          <p className="notes">{open.notes || "Aucune note écrite pour cette séance."}</p>
          <div className="two">
            <button className="btn pink" onClick={() => { const r = open; setOpen(null); onEdit(r) }}>Modifier</button>
            <button className="btn out" onClick={() => del(open)}>Supprimer</button>
          </div>
        </Modal>
      )}
      {ask && <Confirm title="SUPPRIMER CETTE SÉANCE ?" name={`« ${ask.title} »`} text="Elle sera effacée définitivement, avec ta note et ton avis." keep="GARDER LA SÉANCE" yes="Supprimer" busy={delBusy} error={delErr} onKeep={() => setAsk(null)} onYes={doDel} />}
    </div>
  )
}
