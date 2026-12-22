import { useEffect, useRef, useState } from 'react'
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
const TABS = [['seances', 'Séances'], ['toi', 'Pour toi'], ['add', ''], ['stats', 'Stats'], ['badges', 'Badges']]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState('seances')
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(null)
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
  // Bouton « retour » du téléphone / du navigateur : chaque écran ouvert (compte, ajout, récap, mentions, onglet hors Séances) ajoute une entrée à l'historique, et « retour » ferme l'écran du dessus au lieu de quitter l'appli.
  const st = useRef({})
  st.current = { legal, editing, adding, view, tab }
  const pushed = useRef(0)
  const closeTop = () => {
    const s = st.current
    if (s.legal) setLegal(null)
    else if (s.editing) setEditing(null)
    else if (s.adding) setAdding(false)
    else if (s.view) setView(null)
    else if (s.tab !== 'seances') setTab('seances')
  }
  const openScreen = (fn) => { window.history.pushState({ dr: 1 }, ''); pushed.current += 1; fn() }
  const back = () => { if (pushed.current > 0) window.history.back(); else closeTop() }
  const goTab = (t) => { if (t === tab) return; if (tab === 'seances') openScreen(() => setTab(t)); else if (t === 'seances') back(); else setTab(t) }
  useEffect(() => {
    const f = () => { if (pushed.current > 0) pushed.current -= 1; closeTop() }
    window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (pathLegal) return <><Brand /><Legal page={pathLegal} onBack={() => setPathLegal(null)} onOpen={setPathLegal} /></>
  if (session === undefined) return <div className="splash"><img src="/logo-ticket.png" alt="Dernier Rang" width="260" height="115" /></div>
  if (!session) return <Login />
  if (legal) return <><Brand /><Legal page={legal} onBack={back} onOpen={setLegal} /></>
  if (view === 'recap') return <><Brand /><Recap onBack={back} /></>
  if (view === 'account') return <><Brand /><Account onBack={back} /></>
  if (editing) return <><Brand /><AddScreening initial={editing} onClose={(saved) => { back(); if (saved) setVersion((v) => v + 1) }} /></>
  if (adding) return <><Brand /><AddScreening onClose={(saved) => { back(); if (saved) { setVersion((v) => v + 1); supabase.from('screenings').select('id', { count: 'exact', head: true }).then(({ count }) => { if (count === 1) setReward(true) }) } }} /></>
  return (
    <div className="app">
      {reward && <Reward onClose={() => setReward(false)} onStats={() => { setReward(false); goTab('stats') }} />}
      {tour && <Tour onTab={setTab} onClose={() => setTour(false)} />}
      <Brand onAccount={() => openScreen(() => setView('account'))} />
      <main>
        {tab === 'seances' && <History key={version} onAccount={() => openScreen(() => setView('account'))} onEdit={(r) => openScreen(() => setEditing(r))} onReco={() => goTab('toi')} onAdd={() => openScreen(() => setAdding(true))} />}
        {tab === 'toi' && <Recos />}
        {tab === 'stats' && <Stats key={version} onAdd={() => openScreen(() => setAdding(true))} onRecap={() => openScreen(() => setView('recap'))} />}
        {tab === 'badges' && <Badges key={version} />}
        <LegalFooter onOpen={(p) => openScreen(() => setLegal(p))} />
      </main>
      <nav className="nav" aria-label="Navigation principale">
        {TABS.map(([id, label]) => id === 'add'
          ? <button key={id} className="plus" onClick={() => openScreen(() => setAdding(true))} aria-label="Ajouter une séance">+</button>
          : <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => goTab(id)}>{ICONS[id]}<span>{label}</span></button>)}
      </nav>
    </div>
  )
}
