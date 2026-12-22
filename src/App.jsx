import { useEffect, useRef, useState } from 'react'
import { pushEntry, release, entryLive, replaceUrl, runGuard, setGuard } from './nav'
import { supabase } from './supabase'
import Login from './Login'
import History from './History'
import Stats from './Stats'
import AddScreening from './AddScreening'
import Account from './Account'
import Recos from './Recos'
import Brand from './Brand'
import Tour, { tourSeen } from './Tour'
import Reward from './Reward'
import { setFlagUser, isAfterLaunch } from './flags'
import Badges from './Badges'
import Recap from './Recap'
import Legal, { LegalFooter, PAGE_BY_SLUG } from './Legal'

const S = { 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
const ICONS = {
  seances: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 6v12M16 6v12" /></svg>,
  stats: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><path d="M6 20V13M12 20V5M18 20V10" /></svg>,
  badges: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><circle cx="12" cy="9" r="6" /><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7" /></svg>,
  toi: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><path d="M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z" /></svg>,
}
const TAB_URL = { seances: '/', toi: '/pour-toi', stats: '/stats', badges: '/badges' }
const URL_TAB = Object.fromEntries(Object.entries(TAB_URL).map(([k, v]) => [v, k]))
const here = () => window.location.pathname.replace(/\/+$/, '') || '/'
const TABS = [['seances', 'Séances'], ['toi', 'Pour toi'], ['add', ''], ['stats', 'Stats'], ['badges', 'Badges']]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState(() => URL_TAB[here()] || 'seances')
  const [adding, setAdding] = useState(() => here() === '/ajouter')
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(() => ({ '/compte': 'account', '/recap': 'recap' })[here()] || null)
  const [editing, setEditing] = useState(null)
  const [legal, setLegal] = useState(null)
  const [tour, setTour] = useState(false)
  const [reward, setReward] = useState(false)
  const tourEligible = (created) => !tourSeen() && isAfterLaunch(created) && Date.now() - new Date(created).getTime() < 14 * 864e5
  const [pathLegal, setPathLegal] = useState(() => PAGE_BY_SLUG[window.location.pathname.slice(1).replace(/\/$/, '')] || null)
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) { // session révoquée côté serveur (ex. déconnexion ailleurs) : on repart proprement sur l'écran de connexion
        const { error } = await supabase.auth.getUser()
        if (error && [400, 401, 403].includes(error.status)) { await supabase.auth.signOut({ scope: 'local' }); return setSession(null) }
      }
      setSession(data.session)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    const created = session?.user?.created_at
    setFlagUser(session?.user?.id)
    if (tourEligible(created)) setTour(true)
  }, [session])
  useEffect(() => { // « Revoir le tutoriel » depuis Mon compte
    const f = () => { setView(null); setTab('seances'); setTour(true) }
    window.addEventListener('dr-tour', f); return () => window.removeEventListener('dr-tour', f)
  }, [])
  // Bouton « retour » du téléphone / du navigateur : chaque écran ouvert (onglet hors Séances, compte, ajout, récap, mentions) ajoute une entrée à l'historique avec sa propre adresse ; « retour » ferme l'écran du dessus au lieu de quitter l'appli.
  const ent = useRef({})
  const tabRef = useRef(tab)
  tabRef.current = tab
  const closeGuarded = (kind) => () => { // quitter un formulaire commencé demande confirmation
    if (runGuard()) { ent.current[kind] = pushEntry(closeGuarded(kind), kind === 'adding' ? '/ajouter' : undefined); return }
    if (kind === 'adding') setAdding(false); else setEditing(null)
  }
  const closers = { legal: () => setLegal(null), view: () => setView(null), tab: () => setTab('seances'), adding: closeGuarded('adding'), editing: closeGuarded('editing') }
  const openScreen = (kind, apply, url) => { ent.current[kind] = pushEntry(closers[kind], url); apply() }
  const closeScreen = (kind) => {
    if (entryLive(ent.current[kind])) { window.history.back(); return }
    ({ legal: () => setLegal(null), view: () => setView(null), adding: () => setAdding(false), editing: () => setEditing(null) })[kind]()
    replaceUrl(TAB_URL[tabRef.current] || '/')
  }
  useEffect(() => { // un écran fermé autrement que par « retour » retire son entrée de l'historique
    const on = { legal: !!legal, view: !!view, adding, editing: !!editing, tab: tab !== 'seances' }
    for (const k of Object.keys(on)) if (!on[k] && ent.current[k]) { release(ent.current[k]); ent.current[k] = null }
  })
  const showTab = (t) => { setTab(t); replaceUrl(TAB_URL[t] || '/') }
  const goTab = (t) => {
    if (t === tab) return
    if (t === 'seances') { if (entryLive(ent.current.tab)) window.history.back(); else showTab('seances'); return }
    if (tab === 'seances') openScreen('tab', () => setTab(t), TAB_URL[t])
    else showTab(t)
  }
  const openAdd = () => openScreen('adding', () => setAdding(true), '/ajouter')
  const openAccount = () => openScreen('view', () => setView('account'), '/compte')
  const openRecap = () => openScreen('view', () => setView('recap'), '/recap')
  if (pathLegal) return <><Brand /><main id="main" tabIndex={-1}><Legal page={pathLegal} onBack={() => setPathLegal(null)} onOpen={setPathLegal} /></main></>
  if (session === undefined) return <div className="splash"><img src="/logo-ticket.png" alt="Dernier Rang" width="260" height="115" /></div>
  if (!session) return <Login />
  if (legal) return <><Brand /><main id="main" tabIndex={-1}><Legal page={legal} onBack={() => closeScreen('legal')} onOpen={setLegal} /></main></>
  if (view === 'recap') return <><Brand /><main id="main" tabIndex={-1}><Recap onBack={() => closeScreen('view')} /></main></>
  if (view === 'account') return <><Brand /><main id="main" tabIndex={-1}><Account onBack={() => closeScreen('view')} /></main></>
  if (editing) return <><Brand /><main id="main" tabIndex={-1}><AddScreening initial={editing} onClose={(saved) => { closeScreen('editing'); if (saved) setVersion((v) => v + 1) }} /></main></>
  if (adding) return <><Brand /><main id="main" tabIndex={-1}><AddScreening onClose={(saved) => { closeScreen('adding'); if (saved) { setVersion((v) => v + 1); supabase.from('screenings').select('id', { count: 'exact', head: true }).then(({ count }) => { if (count === 1) setReward(true) }) } }} /></main></>
  return (
    <div className="app">
      {reward && <Reward onClose={() => setReward(false)} onStats={() => { setReward(false); goTab('stats') }} />}
      {tour && <Tour onTab={showTab} onClose={() => setTour(false)} />}
      <Brand onAccount={openAccount} />
      <main id="main" tabIndex={-1}>
        {tab === 'seances' && <History key={version} onAccount={openAccount} onEdit={(r) => openScreen('editing', () => setEditing(r))} onReco={() => goTab('toi')} onAdd={openAdd} />}
        {tab === 'toi' && <Recos />}
        {tab === 'stats' && <Stats key={version} onAdd={openAdd} onRecap={openRecap} />}
        {tab === 'badges' && <Badges key={version} />}
        <LegalFooter onOpen={(p) => openScreen('legal', () => setLegal(p))} />
      </main>
      <nav className="nav" aria-label="Navigation principale">
        {TABS.map(([id, label]) => id === 'add'
          ? <button key={id} className="plus" onClick={openAdd} aria-label="Ajouter une séance">+</button>
          : <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => goTab(id)}>{ICONS[id]}<span>{label}</span></button>)}
      </nav>
    </div>
  )
}
