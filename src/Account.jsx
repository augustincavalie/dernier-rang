import { useEffect, useRef, useState } from 'react'
import { useStacked } from './nav'
import { supabase } from './supabase'
import CinemaPicker from './CinemaPicker'
import { LegalHome } from './Legal'
import Modal from './Modal'
import Confirm from './Confirm'
import { todayLocal, parseDay } from './utils'
import InstallGuide, { isStandalone } from './Install'
import { pushSupported, enablePush, disablePush, updatePrefs, loadPrefs } from './push'

const CONTACT = 'contact@dernier-rang.fr'
const csvCell = (v) => { const s = Array.isArray(v) ? v.join(', ') : v ?? ''; return `"${String(s).replace(/"/g, '""')}"` }
const HELP = [
  ['Ajouter une séance', "Appuie sur le bouton + en bas, cherche le film, choisis le cinéma, puis valide. Tu peux ajouter une séance à partir du 1er janvier 2026, jamais dans le futur."],
  ['Tes stats', "L’onglet Stats résume ton mois (flèches pour changer de mois) ou l’ensemble de tes séances (Total). Appuie sur une carte pour voir le détail."],
  ['Les badges', "Ils se débloquent selon tes habitudes : régularité, genres variés, séances de nuit… Chaque badge a plusieurs niveaux."],
  ['Pour toi', "L’onglet Pour toi propose des films à l’affiche et bientôt en salle, choisis selon tes séances et tes notes. Plus tu en ajoutes, plus c’est juste."],
  ['Tes notes', "Elles sont strictement personnelles : elles ne sont comparées à personne."],
  ['Le récap', "Un récap de ton année de cinéma arrive en décembre. Tu le trouves en bas de la page Stats."],
]

const today = todayLocal

export default function Account({ onBack }) {
  const [user, setUser] = useState(null)
  const [cinemas, setCinemas] = useState([])
  const [subs, setSubs] = useState([])
  const [page, openPage, closePage] = useStacked()
  const [favName, setFavName] = useState('')
  const [legal, openLegal, closeLegal] = useStacked()
  const [help, setHelp] = useState(false)
  const [install, setInstall] = useState(false)
  const [del, setDel] = useState(0)
  const [pp, setPp] = useState(null) // null = chargement, false = désactivées, objet = réglages
  const [pmsg, setPmsg] = useState('')
  useEffect(() => { if (page === 'notif' && pushSupported()) loadPrefs().then((r) => setPp(r || false)) }, [page])
  const togglePush = async () => {
    setPmsg('')
    if (pp) { await disablePush(); setPp(false); return }
    const r = await enablePush({ inactivity: true, recap: true, yearRecap: true })
    if (r.ok) setPp({ inactivity: true, recap: true, yearRecap: true })
    else setPmsg(r.reason === 'denied' ? "Les notifications sont bloquées pour l’app. Autorise-les dans les réglages de ton téléphone, puis réessaie." : "Impossible d’activer les notifications pour l’instant. Réessaie plus tard.")
  }
  const setPref = async (k, v) => { const n = { ...pp, [k]: v }; setPp(n); await updatePrefs(n) }
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState(false)
  const [delErr, setDelErr] = useState('')
  const [f, setF] = useState({ name: '', price: '', period: 'mois', start_date: today(), end_date: '' })
  const load = async () => {
    setUser((await supabase.auth.getUser()).data.user)
    setSubs((await supabase.from('subscriptions').select('*').order('start_date', { ascending: false })).data || [])
  }
  useEffect(() => { load() }, [])
  const favId = user?.user_metadata?.favorite_cinema_id || ''
  useEffect(() => {
    if (!favId) { setFavName(''); return }
    supabase.from('cinemas').select('name').eq('id', favId).maybeSingle().then(({ data }) => setFavName(data?.name || ''))
  }, [favId])
  const setFav = async (id) => { const { data } = await supabase.auth.updateUser({ data: { favorite_cinema_id: id || null } }); if (data?.user) setUser(data.user) }
  const blank = () => ({ name: '', price: '', period: 'mois', start_date: today(), end_date: '' })
  const [editId, setEditId] = useState(null) // abonnement en cours de modification
  const formRef = useRef(null)
  useEffect(() => { if (editId) formRef.current?.scrollIntoView({ block: 'center' }) }, [editId])
  const [formErr, setFormErr] = useState('')
  const [formBusy, setFormBusy] = useState(false)
  const editSub = (s) => { setFormErr(''); setEditId(s.id); setF({ name: s.name, price: String(s.price), period: s.period, start_date: s.start_date, end_date: s.end_date || '' }) }
  const resetForm = () => { setFormErr(''); setEditId(null); setF(blank()) }
  useEffect(() => { if (page !== 'subs') resetForm() }, [page])
  const saveSub = async () => {
    if (formBusy) return
    const price = +String(f.price).replace(',', '.')
    if (!f.name.trim() || f.price === '' || !(price >= 0)) { setFormErr('Indique le nom et le tarif.'); return }
    if (!f.start_date) { setFormErr('Indique la date de début.'); return }
    if (f.end_date && f.end_date < f.start_date) { setFormErr('La date de fin doit être après la date de début.'); return }
    setFormErr(''); setFormBusy(true)
    const row = { name: f.name.trim(), price, period: f.period, start_date: f.start_date, end_date: f.end_date || null }
    const { error } = editId ? await supabase.from('subscriptions').update(row).eq('id', editId) : await supabase.from('subscriptions').insert(row)
    setFormBusy(false)
    if (error) { console.error(error); setFormErr('Impossible d’enregistrer l’abonnement. Vérifie ta connexion puis réessaie.'); return }
    resetForm(); load()
  }
  const [askSub, setAskSub] = useState(null)
  const [subErr, setSubErr] = useState('')
  const [subBusy, setSubBusy] = useState(false)
  const delSub = async () => {
    setSubBusy(true); setSubErr('')
    const { error } = await supabase.from('subscriptions').delete().eq('id', askSub.id)
    setSubBusy(false)
    if (error) { console.error(error); setSubErr(error.code === '23503' ? 'Cet abonnement est lié à des séances : il ne peut pas être supprimé. Si tu ne l’as plus, garde-le, puis touche « Modifier » et indique une date de fin.' : 'La suppression n’a pas pu être faite. Vérifie ta connexion puis réessaie.'); return }
    setAskSub(null); load()
  }
  const deleteAccount = async () => {
    setBusy(true); setDelErr('')
    const { error } = await supabase.rpc('delete_my_account')
    if (error) { console.error(error); setDelErr(`La suppression n’a pas pu être faite. Écris-nous à ${CONTACT} et nous la ferons pour toi.`); setBusy(false); return }
    await supabase.auth.signOut({ scope: 'local' })
  }
  const exportCsv = async () => {
    const { data } = await supabase.from('screenings').select('*, cinemas(name), subscriptions(name)').order('seen_on')
    const head = ['Date', 'Heure', 'Film', 'Année', 'Durée (min)', 'Genres', 'Réalisateurs', 'Acteurs', 'Cinéma', 'Langue', 'Type de séance', 'Offre', 'Prix payé (€)', 'Avec qui', 'Note /10', 'Notes']
    const lines = (data || []).map((r) => [r.seen_on, r.seen_time?.slice(0, 5), r.title, r.release_year, r.runtime, r.genres, r.directors, r.actors, r.cinemas?.name, r.language, r.format, r.subscriptions?.name, r.price_paid, r.with_who, r.rating, r.notes].map(csvCell).join(';'))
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
  if (legal) return <LegalHome onBack={closeLegal} />
  const fmt = (d) => parseDay(d).toLocaleDateString('fr-FR')
  const sub = (title, children) => (
    <div className="page">
      <header><h1>{title}</h1><button className="pill" onClick={closePage}>Retour</button></header>
      {children}
    </div>
  )
  const sym = (c) => ({ background: c })
  const row = (c, ico, title, text, onClick) => (
    <button className="mrow" onClick={onClick}>
      <span className="mico" style={sym(c)}>{ico}</span>
      <span className="mtxt"><b>{title}</b><small>{text}</small></span>
      <span className="chev">›</span>
    </button>
  )
  const PLAY = <svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 5v14l11-7z" fill="#fff" /></svg>
  const DOWN = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>
  const subSummary = subs.length === 0 ? 'Aucun abonnement' : `${subs[0].name} · ${Number(subs[0].price).toFixed(2).replace('.', ',')} € / ${subs[0].period === 'an' ? 'an' : 'mois'}${subs.length > 1 ? ` (+${subs.length - 1})` : ''}`
  let content
  if (page === 'cinema') content = sub('CINÉMA HABITUEL', <>
    <p className="small left">Il sera proposé par défaut quand tu ajoutes une séance.</p>
    <CinemaPicker value={favId} onChange={(id) => setFav(id)} />
  </>)
  else if (page === 'subs') content = sub('MES ABONNEMENTS', <>
    {subs.length === 0 && <p className="empty">Aucun abonnement déclaré.</p>}
    {subs.map((s) => (
      <div className="row" key={s.id}>
        <div className="info"><b>{s.name}</b>
          <small>{Number(s.price).toFixed(2).replace('.', ',')} € / {s.period === 'an' ? 'an' : 'mois'} · depuis le {fmt(s.start_date)}{s.end_date ? ` jusqu’au ${fmt(s.end_date)}` : ''}</small></div>
        <div className="sub-act"><button className="link" onClick={() => editSub(s)} aria-label={`Modifier ${s.name}`}>Modifier</button>
          <button className="link" onClick={() => { setSubErr(''); setAskSub(s) }} aria-label={`Supprimer ${s.name}`}>Supprimer</button></div>
      </div>
    ))}
    <h2>{editId ? 'MODIFIER L’ABONNEMENT' : 'AJOUTER UN ABONNEMENT'}</h2>
    <div className="card" ref={formRef}>
      <label className="lbl" htmlFor="s-name">NOM</label><input id="s-name" placeholder="Ex. : Pass illimité" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="two" style={{ alignItems: 'flex-end' }}>
        <div><label className="lbl" htmlFor="s-price">TARIF (€)</label><input id="s-price" inputMode="decimal" placeholder="0,00" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(',', '.') })} /></div>
        <div className="chips" role="group" aria-label="Périodicité">{['mois', 'an'].map((p) => <button type="button" key={p} className={'chip' + (f.period === p ? ' on' : '')} aria-pressed={f.period === p} onClick={() => setF({ ...f, period: p })}>Par {p}</button>)}</div>
      </div>
      <div className="two">
        <div><label className="lbl" htmlFor="s-start">DÉBUT</label><input id="s-start" type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></div>
        <div><label className="lbl" htmlFor="s-end">FIN (FACULTATIF)</label><input id="s-end" type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></div>
      </div>
      {editId && !f.end_date && <button type="button" className="link" onClick={() => setF({ ...f, end_date: today() })}>Je ne l’ai plus : mettre fin aujourd’hui</button>}
      {formErr && <p className="err" role="alert">{formErr}</p>}
      <button className="btn pink" onClick={saveSub} disabled={formBusy}>{editId ? 'ENREGISTRER' : 'AJOUTER L’ABONNEMENT'}</button>
      {editId && <button className="btn out" onClick={resetForm} disabled={formBusy}>Annuler</button>}
      <small>L’abonnement est réparti sur sa période dans tes stats de dépenses.</small>
    </div>
  </>)
  else if (page === 'data') content = sub('MES DONNÉES', <>
    <p className="small left">Récupère toutes tes séances dans un fichier.</p>
    <button className="btn white" onClick={exportCsv}>Exporter mes séances (Excel, CSV)</button>
    <button className="btn out" onClick={exportData}>Exporter en JSON</button>
  </>)
  else if (page === 'notif') content = sub('NOTIFICATIONS', <>
    <p className="small left">Une notification par semaine au maximum, jamais de pub. Désactivées par défaut.</p>
    {!pushSupported() ? (
      <p className="lg">{/iPhone|iPad/i.test(navigator.userAgent) && !isStandalone() ? "Sur iPhone, ajoute d’abord Dernier Rang à ton écran d’accueil, puis rouvre l’app depuis l’icône pour activer les notifications." : "Ton navigateur ne permet pas les notifications."}</p>
    ) : (<>
      <button className={'btn ' + (pp ? 'out' : 'pink')} onClick={togglePush} disabled={pp === null}>{pp ? 'DÉSACTIVER SUR CET APPAREIL' : 'ACTIVER SUR CET APPAREIL'}</button>
      {pmsg && <p className="small left" role="status">{pmsg}</p>}
      {pp && <div className="chips">
        <button type="button" className={'chip' + (pp.recap ? ' on' : '')} aria-pressed={!!pp.recap} onClick={() => setPref('recap', !pp.recap)}>Récap du mois</button>
        <button type="button" className={'chip' + (pp.yearRecap ? ' on' : '')} aria-pressed={!!pp.yearRecap} onClick={() => setPref('yearRecap', !pp.yearRecap)}>Récap de fin d’année prêt</button>
        <button type="button" className={'chip' + (pp.inactivity ? ' on' : '')} aria-pressed={!!pp.inactivity} onClick={() => setPref('inactivity', !pp.inactivity)}>Rappel après 10 jours sans séance</button>
      </div>}
    </>)}
    {!pushSupported() && !isStandalone() && /iPhone|iPad/i.test(navigator.userAgent) && <button className="btn pink" onClick={() => setInstall(true)}>Voir comment installer l’app</button>}
  </>)
  else if (page === 'help') content = sub('AIDE', <>
    <button className="btn pink" onClick={() => setInstall(true)}>Installer l’app sur l’écran d’accueil</button>
    <button className="btn out" onClick={() => setHelp(true)}>Comment ça marche</button>
    <button className="btn out" onClick={() => window.dispatchEvent(new Event('dr-tour'))}>Revoir le tutoriel</button>
    <a className="btn white contact" href={`mailto:${CONTACT}?subject=${encodeURIComponent('Dernier Rang : mon retour')}`}>Une idée, un bug ? Écris-nous</a>
  </>)
  else content = (
    <div className="page">
      <header><h1>MON COMPTE</h1><button className="pill" onClick={onBack}>Retour</button></header>
      <div className="card me">
        <span className="avatar">{(user.email || '?').charAt(0).toUpperCase()}</span>
        <div className="mtxt"><b>{user.email}</b><small>{user.app_metadata?.provider === 'google' ? 'Connecté avec Google' : 'Connecté par e-mail'}</small></div>
      </div>
      <div className="mrows">
        {row('#7828e6', PLAY, 'Cinéma habituel', favName || 'Pas encore choisi', () => openPage('cinema'))}
        {row('#ff2e93', '€', 'Abonnements', subSummary, () => openPage('subs'))}
        {row('#19a0c8', DOWN, 'Mes données', 'Export CSV, JSON', () => openPage('data'))}
        {row('#2fb36b', '♪', 'Notifications', 'Récap du mois, rappels', () => openPage('notif'))}
        {row('#e68c1e', '?', 'Aide', 'Comment ça marche, nous écrire', () => openPage('help'))}
        {row('#5a5f8c', '§', 'Informations légales', 'Mentions, confidentialité', () => openLegal(true))}
      </div>
      <button className="btn out" onClick={() => setOut(true)}>Se déconnecter</button>
      <button className="del-link" onClick={() => { setDel(1); setDelErr('') }}>Supprimer mon compte</button>
      <p className="small">Données de films : TMDB. Données de cinémas : © les contributeurs d’OpenStreetMap, licence ODbL.</p>
    </div>
  )
  return (
    <>
      {content}
      {askSub && <Confirm title="SUPPRIMER CET ABONNEMENT ?" name={`« ${askSub.name} »`} text="Il disparaîtra de tes abonnements et du calcul de tes dépenses." keep="GARDER L’ABONNEMENT" yes="Supprimer" busy={subBusy} error={subErr} onKeep={() => setAskSub(null)} onYes={delSub} />}
      {install && <InstallGuide onClose={() => setInstall(false)} />}
      {del === 1 && (
        <Modal title="SUPPRESSION DU COMPTE" onClose={() => setDel(0)}>
          <p className="lg"><b>Tu veux vraiment supprimer ton compte ?</b></p>
          <p className="lg">Pense à exporter tes séances avant (rubrique « Mes données »).</p>
          <button className="btn pink" onClick={() => setDel(0)}>FAIRE DEMI-TOUR</button>
          <button className="btn danger" onClick={() => setDel(2)}>Oui, continuer</button>
        </Modal>
      )}
      {del === 2 && (
        <Modal title="ATTENTION" onClose={() => !busy && setDel(0)}>
          <p className="lg"><b>Ton compte va être supprimé.</b></p>
          <p className="lg">Cette action est <b>définitive</b>. Seront effacés immédiatement : toutes tes séances, notes et notes écrites, tes abonnements, ton cinéma habituel, ton compte et ton adresse e-mail.</p>
          <p className="lg">Si tu t’es connecté avec Google, tu peux aussi retirer l’accès de Dernier Rang depuis ton compte Google (myaccount.google.com, rubrique Sécurité, puis « Connexion via Google »).</p>
          {delErr && <p className="err" role="alert">{delErr}</p>}
          <button className="btn pink" disabled={busy} onClick={() => setDel(0)}>ANNULER</button>
          <button className="btn danger" disabled={busy} onClick={deleteAccount}>{busy ? 'Suppression…' : 'Valider la suppression'}</button>
        </Modal>
      )}
      {out && <Confirm title="SE DÉCONNECTER ?" text="Tes séances restent enregistrées. Pour revenir, il suffira de te reconnecter avec ton adresse e-mail (ou Google)." keep="RESTER CONNECTÉ" yes="Me déconnecter" onKeep={() => setOut(false)} onYes={() => supabase.auth.signOut({ scope: 'local' })} />}
      {help && <Modal title="Comment ça marche" onClose={() => setHelp(false)}>{HELP.map(([t, d]) => <div key={t}><h2>{t.toUpperCase()}</h2><p className="lg">{d}</p></div>)}</Modal>}
    </>
  )
}
