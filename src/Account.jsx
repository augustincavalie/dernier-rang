import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import CinemaPicker from './CinemaPicker'
import { LegalHome } from './Legal'
import Modal from './Modal'

const CONTACT = 'contact@dernier-rang.fr'
const csvCell = (v) => { const s = Array.isArray(v) ? v.join(', ') : v ?? ''; return `"${String(s).replace(/"/g, '""')}"` }
const HELP = [
  ['Ajouter une séance', "Appuie sur le bouton + en bas, cherche le film, choisis le cinéma, puis valide. Tu peux ajouter une séance à partir du 1er novembre 2026, jamais dans le futur."],
  ['Tes stats', "L'onglet Stats résume ton mois (flèches pour changer de mois) ou l'ensemble de tes séances (Total). Appuie sur une carte pour voir le détail."],
  ['Les badges', "Ils se débloquent selon tes habitudes : régularité, genres variés, séances de nuit… Chaque badge a plusieurs niveaux."],
  ['Pour toi', "Des films à l'affiche choisis selon tes séances et tes notes. Plus tu en ajoutes, plus c'est juste."],
  ['Tes notes', "Elles sont strictement personnelles : elles ne sont comparées à personne."],
  ['Le récap', "Un récap de ton année de cinéma arrive plus tard."],
]

const today = () => new Date().toISOString().slice(0, 10)

export default function Account({ onBack }) {
  const [user, setUser] = useState(null)
  const [cinemas, setCinemas] = useState([])
  const [subs, setSubs] = useState([])
  const [legal, setLegal] = useState(false)
  const [help, setHelp] = useState(false)
  const [del, setDel] = useState(0)
  const [busy, setBusy] = useState(false)
  const [delErr, setDelErr] = useState('')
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
  const deleteAccount = async () => {
    setBusy(true); setDelErr('')
    const { error } = await supabase.rpc('delete_my_account')
    if (error) { console.error(error); setDelErr(`La suppression n'a pas pu être faite. Écris-nous à ${CONTACT} et nous la ferons pour toi.`); setBusy(false); return }
    await supabase.auth.signOut({ scope: 'local' })
  }
  const exportCsv = async () => {
    const { data } = await supabase.from('screenings').select('*, cinemas(name), subscriptions(name)').order('seen_on')
    const head = ['Date', 'Heure', 'Film', 'Année', 'Durée (min)', 'Genres', 'Réalisateurs', 'Cinéma', 'Langue', 'Type de séance', 'Offre', 'Prix payé (€)', 'Avec qui', 'Note /10', 'Notes']
    const lines = (data || []).map((r) => [r.seen_on, r.seen_time?.slice(0, 5), r.title, r.release_year, r.runtime, r.genres, r.directors, r.cinemas?.name, r.language, r.format, r.subscriptions?.name, r.price_paid, r.with_who, r.rating, r.notes].map(csvCell).join(';'))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + [head.map(csvCell).join(';'), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    a.download = 'mes-seances.csv'; a.click()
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
      <h2>E-MAIL</h2><div className="card"><b>{user.email}</b><small>{user.app_metadata?.provider === 'google' ? 'Connecté avec Google' : 'Connecté par e-mail'}</small></div>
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
      <h2>AIDE</h2>
      <button className="btn out" onClick={() => setHelp(true)}>Comment ça marche</button>
      <a className="btn white contact" href={`mailto:${CONTACT}?subject=${encodeURIComponent('Dernier Rang : mon retour')}`}>Une idée, un bug ? Écris-nous</a>
      <button className="btn out" onClick={() => setLegal(true)}>Informations légales</button>
      <h2>MES DONNÉES</h2>
      <button className="btn white" onClick={exportCsv}>Exporter mes séances (Excel, CSV)</button>
      <button className="btn out" onClick={exportData}>Exporter en JSON</button>
      <button className="btn out" onClick={() => supabase.auth.signOut()}>Se déconnecter</button>
      <button className="btn danger" onClick={() => { setDel(1); setDelErr('') }}>Supprimer mon compte</button>
      <p className="small">Données de films : TMDB. Données de cinémas : © les contributeurs d'OpenStreetMap, licence ODbL.</p>
      {del === 1 && (
        <Modal title="Êtes-vous sûr ?" onClose={() => setDel(0)}>
          <p className="lg"><b>Êtes-vous sûr de vouloir supprimer votre compte ?</b></p>
          <p className="lg">Pense à exporter tes séances avant (boutons « Exporter » plus haut).</p>
          <button className="btn pink" onClick={() => setDel(0)}>FAIRE DEMI-TOUR</button>
          <button className="link" style={{ display: 'block', margin: '8px auto', fontSize: 13 }} onClick={() => setDel(2)}>Oui</button>
        </Modal>
      )}
      {del === 2 && (
        <Modal title="Attention" onClose={() => !busy && setDel(0)}>
          <p className="lg"><b>Votre compte va être supprimé.</b></p>
          <p className="lg">Cette action est <b>définitive</b>. Seront effacés immédiatement : toutes tes séances, notes et notes écrites, tes abonnements, ton cinéma habituel, ton compte et ton adresse e-mail.</p>
          <p className="lg">Si tu t'es connecté avec Google, tu peux aussi retirer l'accès de Dernier Rang depuis ton compte Google (myaccount.google.com, rubrique Sécurité, puis « Connexion via Google »).</p>
          {delErr && <p className="err">{delErr}</p>}
          <button className="btn pink" disabled={busy} onClick={() => setDel(0)}>ANNULER</button>
          <button className="link" style={{ display: 'block', margin: '8px auto', fontSize: 13 }} disabled={busy} onClick={deleteAccount}>{busy ? 'Suppression…' : 'Valider la suppression'}</button>
        </Modal>
      )}
      {help && <Modal title="Comment ça marche" onClose={() => setHelp(false)}>{HELP.map(([t, d]) => <div key={t}><h2>{t.toUpperCase()}</h2><p className="lg">{d}</p></div>)}</Modal>}
    </div>
  )
}
