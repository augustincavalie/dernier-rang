import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import CinemaPicker from './CinemaPicker'
import Modal from './Modal'
import { todayLocal } from './utils'
import InstallGuide, { isStandalone, installSeen } from './Install'
import { pushSupported, currentSubscription, enablePush } from './push'

const today = todayLocal

// Carte « Bien démarrer » : cinéma habituel, abonnement, écran d’accueil et notifications (les deux derniers seulement si l’appareil le permet).
// La première séance n’est pas une étape : une fois tout configuré, un message de félicitations l’invite à l’ajouter quand l’utilisateur veut.
export default function Start({ hasScreening, onAdd, onVisible }) {
  const [user, setUser] = useState(null)
  const [subs, setSubs] = useState(null)
  const [favName, setFavName] = useState('')
  const [open, setOpen] = useState(null)
  const [f, setF] = useState({ name: '', price: '', period: 'mois', start_date: today() })
  const [msg, setMsg] = useState('')
  const [guide, setGuide] = useState(false)
  const [pushOn, setPushOn] = useState(null)
  const [pmsg, setPmsg] = useState('')
  const load = async () => {
    const { data } = await supabase.auth.getUser(); setUser(data.user)
    const { data: s } = await supabase.from('subscriptions').select('id,name').order('start_date', { ascending: false }); setSubs(s || [])
  }
  useEffect(() => { load(); if (pushSupported()) currentSubscription().then((x) => setPushOn(!!x)).catch(() => setPushOn(false)) }, [])
  const meta = user?.user_metadata || {}
  const favId = meta.favorite_cinema_id || ''
  useEffect(() => {
    if (!favId) { setFavName(''); return }
    supabase.from('cinemas').select('name').eq('id', favId).maybeSingle().then(({ data }) => setFavName(data?.name || ''))
  }, [favId])
  const setMeta = async (d) => { const { data } = await supabase.auth.updateUser({ data: d }); if (data?.user) setUser(data.user) }
  const canInstall = !isStandalone() && /iPhone|iPad|Android/i.test(navigator.userAgent)
  const canPush = pushSupported() && pushOn !== null && (typeof Notification === 'undefined' || Notification.permission !== 'denied' || pushOn)
  const d1 = !!favId, d2 = (subs?.length || 0) > 0 || !!meta.no_subscription
  const d3 = installSeen(user?.created_at)
  const d4 = !!pushOn || !!meta.notif_skipped
  const list = [[1, d1], [2, d2], ...(canInstall ? [[3, d3]] : []), ...(canPush ? [[4, d4]] : [])]
  const total = list.length, done = list.filter((x) => x[1]).length
  const allDone = done === total
  const visible = !!user && subs !== null && !meta.start_hidden && (!allDone || !hasScreening)
  useEffect(() => { window.drStartVisible = visible; onVisible?.(visible) }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!visible) return null
  const next = list.find((x) => !x[1])?.[0]
  const saveSub = async () => {
    const price = +String(f.price).replace(',', '.')
    if (!f.name.trim() || !(price >= 0) || f.price === '') { setMsg('Indique le nom et le tarif.'); return }
    if (!f.start_date) { setMsg('Indique depuis quand tu as cet abonnement.'); return }
    const { error } = await supabase.from('subscriptions').insert({ name: f.name.trim(), price, period: f.period, start_date: f.start_date })
    if (error) { setMsg("Impossible d’enregistrer l’abonnement pour le moment."); return }
    setOpen(null); setMsg(''); setF({ name: '', price: '', period: 'mois', start_date: today() }); load()
  }
  const activate = async () => {
    setPmsg('')
    const r = await enablePush({ inactivity: true, recap: true, yearRecap: true })
    if (r.ok) { setPushOn(true); setOpen(null) }
    else setPmsg(r.reason === 'denied' ? "Les notifications sont bloquées pour l’app : tu pourras les activer plus tard dans Mon compte." : "Impossible de les activer pour l’instant. Tu pourras réessayer dans Mon compte.")
  }
  const info = {
    1: ['Ton cinéma habituel', d1 ? favName || '…' : 'Il sera proposé à chaque nouvelle séance'],
    2: ['Ton abonnement', d2 ? (subs[0]?.name || "Pas d’abonnement") : 'Carte illimitée, pass… ou aucun'],
    3: ["Ajoute l’app à ton écran d’accueil", d3 ? 'Fait' : "Pour l’ouvrir comme une vraie app"],
    4: ['Active les notifications', d4 ? (pushOn ? 'Activées' : 'Plus tard, dans Mon compte') : 'Ton récap du mois et un coucou si tu oublies le ciné'],
  }
  const go = (n) => { setMsg(''); setPmsg(''); n === 3 ? setGuide(true) : setOpen(n) }
  return (
    <section className={'start-card' + (allDone ? ' fin' : '')} aria-label="Bien démarrer">
      {allDone ? <>
        <div className="start-head"><h2>🎉 TOUT EST PRÊT</h2></div>
        <p className="start-fin">Félicitations, ton profil est bien configuré ! Tes statistiques, tes badges et ton récap se lancent avec ta première séance : ajoute-la quand tu veux, le dernier film que tu as vu ou le prochain.</p>
        <button className="btn pink" onClick={onAdd}>Ajouter ma première séance</button>
      </> : <>
        <div className="start-head"><h2>BIEN DÉMARRER</h2><span>{done}/{total}</span></div>
        <div className="prog"><i style={{ width: `${(done / total) * 100}%` }} /></div>
        {list.map(([n, ok]) => (
          <button key={n} className={'start-row' + (ok ? ' ok' : n === next ? ' next' : '')} onClick={() => go(n)}>
            <span className="start-n">{ok ? '✓' : n}</span>
            <span className="mtxt"><b>{info[n][0]}</b><small>{info[n][1]}</small></span>
            <span className="chev">›</span>
          </button>
        ))}
      </>}
      <button className="link start-hide" onClick={() => setMeta({ start_hidden: true })}>Masquer cette carte</button>
      {guide && <InstallGuide onClose={() => { setGuide(false); load() }} />}
      {open === 1 && <Modal title="CINÉMA HABITUEL" onClose={() => setOpen(null)}>
        <p className="small left">Choisis le cinéma où tu vas le plus souvent. Tu pourras en changer dans Mon compte.</p>
        <CinemaPicker value={favId} onChange={async (id) => { await setMeta({ favorite_cinema_id: id || null }); if (id) setOpen(null) }} />
      </Modal>}
      {open === 4 && <Modal title="NOTIFICATIONS" onClose={() => setOpen(null)}>
        <p className="small left">Ton récap du mois, le récap de fin d’année et un coucou si tu oublies le cinéma. Une notification par semaine au maximum, désactivable à tout moment dans Mon compte.</p>
        {pmsg && <p className="err" role="alert">{pmsg}</p>}
        <button className="btn pink" onClick={activate}>Activer les notifications</button>
        <button className="btn out" onClick={async () => { await setMeta({ notif_skipped: true }); setOpen(null) }}>Plus tard</button>
      </Modal>}
      {open === 2 && <Modal title="ABONNEMENT" onClose={() => setOpen(null)}>
        <p className="small left">Si tu as une carte illimitée ou un abonnement, on répartit son coût dans tes stats de dépenses.</p>
        <label className="lbl" htmlFor="st-name">NOM</label><input id="st-name" placeholder="Ex. : ma carte illimitée" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="two">
          <div><label className="lbl" htmlFor="st-price">TARIF (€)</label><input id="st-price" inputMode="decimal" placeholder="0,00" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
          <div><label className="lbl" htmlFor="st-period">PÉRIODE</label><select id="st-period" value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })}><option value="mois">par mois</option><option value="an">par an</option></select></div>
        </div>
        <label className="lbl" htmlFor="st-start">DEPUIS QUAND ?</label><input id="st-start" type="date" max={today()} value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} />
        <p className="small left">Son coût est compté dans tes stats à partir de ce mois-là.</p>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="btn pink" onClick={saveSub}>Enregistrer</button>
        <button className="btn out" onClick={async () => { await setMeta({ no_subscription: true }); setOpen(null) }}>Je n’ai pas d’abonnement</button>
      </Modal>}
    </section>
  )
}
