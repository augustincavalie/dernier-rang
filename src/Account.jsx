import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import CinemaPicker from './CinemaPicker'
import { LegalHome } from './Legal'

const today = () => new Date().toISOString().slice(0, 10)

export default function Account({ onBack }) {
  const [user, setUser] = useState(null)
  const [cinemas, setCinemas] = useState([])
  const [subs, setSubs] = useState([])
  const [legal, setLegal] = useState(false)
  const [f, setF] = useState({ name: '', price: '', period: 'mois', start_date: today(), end_date: '' })
  const load = async () => {
    setUser((await supabase.auth.getUser()).data.user)
    setSubs((await supabase.from('subscriptions').select('*').order('start_date', { ascending: false })).data || [])
  }
  useEffect(() => { load() }, [])
  const setFav = async (id) => { const { data } = await supabase.auth.updateUser({ data: { favorite_cinema_id: id || null } }); if (data?.user) setUser(data.user) }
  const addSub = async () => {
    if (!f.name || !f.price) return
    const { error } = await supabase.from('subscriptions').insert({ name: f.name, price: +f.price, period: f.period, start_date: f.start_date, end_date: f.end_date || null })
    if (!error) { setF({ ...f, name: '', price: '', end_date: '' }); load() }
  }
  const delSub = async (id) => {
    if (!window.confirm('Supprimer cet abonnement ?')) return
    const { error } = await supabase.from('subscriptions').delete().eq('id', id)
    error ? window.alert('Cet abonnement est utilisé par des séances : impossible de le supprimer.') : load()
  }
  const exportData = async () => {
    const { data } = await supabase.from('screenings').select('*').order('seen_on')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = 'mes-seances.json'; a.click()
  }
  if (!user) return null
  if (legal) return <LegalHome onBack={() => setLegal(false)} />
  const fmt = (d) => new Date(d).toLocaleDateString('fr-FR')
  return (
    <div className="page">
      <header><h1>MON COMPTE</h1><button className="pill" onClick={onBack}>Retour</button></header>
      <h2>E-MAIL</h2><div className="card"><b>{user.email}</b></div>
      <h2>CINÉMA HABITUEL</h2>
      <CinemaPicker value={user.user_metadata?.favorite_cinema_id || ''} onChange={(id) => setFav(id)} />
      <h2>MES ABONNEMENTS</h2>
      {subs.length === 0 && <p className="empty">Aucun abonnement déclaré.</p>}
      {subs.map((s) => (
        <div className="row" key={s.id}>
          <div className="info"><b>{s.name}</b>
            <small>{Number(s.price).toFixed(2).replace('.', ',')} € / {s.period === 'an' ? 'an' : 'mois'} · depuis le {fmt(s.start_date)}{s.end_date ? ` jusqu'au ${fmt(s.end_date)}` : ''}</small></div>
          <button className="link" onClick={() => delSub(s.id)}>Supprimer</button>
        </div>
      ))}
      <div className="card">
        <input placeholder="Nom (ex. Pass illimité)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="two">
          <input inputMode="decimal" placeholder="Tarif (€)" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(',', '.') })} />
          <div className="chips">{['mois', 'an'].map((p) => <button type="button" key={p} className={'chip' + (f.period === p ? ' on' : '')} onClick={() => setF({ ...f, period: p })}>Par {p}</button>)}</div>
        </div>
        <div className="two">
          <div><small>Début</small><input type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></div>
          <div><small>Fin (facultatif)</small><input type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></div>
        </div>
        <button className="btn pink" onClick={addSub}>AJOUTER L'ABONNEMENT</button>
        <small>L'abonnement est réparti sur sa période dans tes stats de dépenses.</small>
      </div>
      <h2>MES DONNÉES</h2>
      <button className="btn white" onClick={exportData}>Exporter mes séances</button>
      <button className="btn out" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
      <button className="btn out" onClick={() => setLegal(true)}>Informations légales</button>
      <p className="small">Données de films : TMDB. Données de cinémas : © les contributeurs d'OpenStreetMap, licence ODbL.</p>
    </div>
  )
}
