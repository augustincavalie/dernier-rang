import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import CinemaPicker from './CinemaPicker'
import Modal from './Modal'
import InstallGuide, { isStandalone, installSeen } from './Install'

const today = () => new Date().toISOString().slice(0, 10)

// Carte « Bien démarrer » : 3 étapes (cinéma habituel, abonnement, première séance), visible tant que tout n'est pas fait.
export default function Start({ hasScreening, onAdd, onVisible }) {
  const [user, setUser] = useState(null)
  const [subs, setSubs] = useState(null)
  const [favName, setFavName] = useState('')
  const [open, setOpen] = useState(null)
  const [f, setF] = useState({ name: '', price: '', period: 'mois' })
  const [msg, setMsg] = useState('')
  const [guide, setGuide] = useState(false)
  const load = async () => {
    const { data } = await supabase.auth.getUser(); setUser(data.user)
    const { data: s } = await supabase.from('subscriptions').select('id,name').order('start_date', { ascending: false }); setSubs(s || [])
  }
  useEffect(() => { load() }, [])
  const meta = user?.user_metadata || {}
  const favId = meta.favorite_cinema_id || ''
  useEffect(() => {
    if (!favId) { setFavName(''); return }
    supabase.from('cinemas').select('name').eq('id', favId).maybeSingle().then(({ data }) => setFavName(data?.name || ''))
  }, [favId])
  const setMeta = async (d) => { const { data } = await supabase.auth.updateUser({ data: d }); if (data?.user) setUser(data.user) }
  const d1 = !!favId, d2 = (subs?.length || 0) > 0 || !!meta.no_subscription, d3 = hasScreening
  const done = [d1, d2, d3].filter(Boolean).length
  const visible = !!user && subs !== null && done < 3 && !meta.start_hidden
  useEffect(() => { window.drStartVisible = visible; onVisible?.(visible) }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!visible) return null
  const next = !d1 ? 1 : !d2 ? 2 : 3
  const saveSub = async () => {
    const price = +String(f.price).replace(',', '.')
    if (!f.name.trim() || !(price >= 0) || f.price === '') { setMsg('Indique le nom et le tarif.'); return }
    const { error } = await supabase.from('subscriptions').insert({ name: f.name.trim(), price, period: f.period, start_date: today() })
    if (error) { setMsg("Impossible d'enregistrer l'abonnement pour le moment."); return }
    setOpen(null); setMsg(''); setF({ name: '', price: '', period: 'mois' }); load()
  }
  const steps = [
    [1, d1, 'Ton cinéma habituel', d1 ? favName || '…' : 'Il sera proposé à chaque nouvelle séance'],
    [2, d2, 'Ton abonnement', d2 ? (subs[0]?.name || 'Pas d\'abonnement') : 'Carte illimitée, pass… ou aucun'],
    [3, d3, 'Ta première séance', d3 ? 'Ajoutée' : 'Ajoute le dernier film que tu as vu'],
  ]
  const canInstall = !isStandalone() && /iPhone|iPad|Android/i.test(navigator.userAgent)
  const instDone = installSeen(user?.created_at)
  const go = (n) => { setMsg(''); n === 3 ? onAdd() : setOpen(n) }
  return (
    <section className="start-card" aria-label="Bien démarrer">
      <div className="start-head"><h2>BIEN DÉMARRER</h2><span>{done}/3</span></div>
      <div className="prog"><i style={{ width: `${(done / 3) * 100}%` }} /></div>
      {steps.map(([n, ok, t, sub]) => (
        <button key={n} className={'start-row' + (ok ? ' ok' : n === next ? ' next' : '')} onClick={() => go(n)}>
          <span className="start-n">{ok ? '✓' : n}</span>
          <span className="mtxt"><b>{t}</b><small>{sub}</small></span>
          <span className="chev">›</span>
        </button>
      ))}
      {canInstall && <button className={'start-row opt' + (instDone ? ' ok' : '')} onClick={() => setGuide(true)}>
        <span className="start-n">{instDone ? '✓' : '＋'}</span>
        <span className="mtxt"><b>Ajoute l'app à ton écran d'accueil</b><small>Facultatif · pour l'ouvrir comme une vraie app</small></span>
        <span className="chev">›</span>
      </button>}
      <button className="link start-hide" onClick={() => setMeta({ start_hidden: true })}>Masquer cette carte</button>
      {guide && <InstallGuide onClose={() => setGuide(false)} />}
      {open === 1 && <Modal title="CINÉMA HABITUEL" onClose={() => setOpen(null)}>
        <p className="small left">Choisis le cinéma où tu vas le plus souvent. Tu pourras en changer dans Mon compte.</p>
        <CinemaPicker value={favId} onChange={async (id) => { await setMeta({ favorite_cinema_id: id || null }); if (id) setOpen(null) }} />
      </Modal>}
      {open === 2 && <Modal title="ABONNEMENT" onClose={() => setOpen(null)}>
        <p className="small left">Si tu as une carte illimitée ou un abonnement, on répartit son coût dans tes stats de dépenses.</p>
        <input placeholder="Nom (ex. : ma carte illimitée)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="two">
          <input inputMode="decimal" placeholder="Tarif (€)" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
          <select value={f.period} onChange={(e) => setF({ ...f, period: e.target.value })}><option value="mois">par mois</option><option value="an">par an</option></select>
        </div>
        {msg && <p className="err">{msg}</p>}
        <button className="btn pink" onClick={saveSub}>Enregistrer</button>
        <button className="btn out" onClick={async () => { await setMeta({ no_subscription: true }); setOpen(null) }}>Je n'ai pas d'abonnement</button>
      </Modal>}
    </section>
  )
}
