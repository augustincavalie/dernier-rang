import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login'
import History from './History'
import Stats from './Stats'
import AddScreening from './AddScreening'
import Account from './Account'
import Recos from './Recos'
import Brand from './Brand'
import InstallGuide, { isStandalone, installSeen } from './Install'
import Tour, { tourSeen } from './Tour'
import Reward from './Reward'
import { setFlagUser, isAfterLaunch } from './flags'
import Badges from './Badges'
import Recap from './Recap'
import Legal, { LegalFooter, PAGE_BY_SLUG } from './Legal'

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
const ICONS = {
  seances: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 6v12M16 6v12" /></svg>,
  stats: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><path d="M6 20V13M12 20V5M18 20V10" /></svg>,
  badges: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><circle cx="12" cy="9" r="6" /><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7" /></svg>,
  recap: <svg viewBox="0 0 24 24" width="26" height="26" {...S}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.5v5l4.5-2.5z" /></svg>,
}
const TABS = [['seances', 'Séances'], ['stats', 'Stats'], ['add', ''], ['badges', 'Badges'], ['recap', 'Récap']]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState('seances')
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(null)
  const [editing, setEditing] = useState(null)
  const [legal, setLegal] = useState(null)
  const [install, setInstall] = useState(false)
  const [tour, setTour] = useState(false)
  const [reward, setReward] = useState(false)
  const tourEligible = (created) => !tourSeen() && isAfterLaunch(created) && Date.now() - new Date(created).getTime() < 14 * 864e5
  const [pathLegal, setPathLegal] = useState(() => PAGE_BY_SLUG[window.location.pathname.slice(1).replace(/\/$/, '')] || null)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    const created = session?.user?.created_at
    setFlagUser(session?.user?.id)
    if (created && !isStandalone() && !installSeen(created) && Date.now() - new Date(created).getTime() < 7 * 864e5) setInstall(true)
    else if (tourEligible(created)) setTour(true)
  }, [session])
  useEffect(() => { // « Revoir le tutoriel » depuis Mon compte
    const f = () => { setView(null); setTab('seances'); setTour(true) }
    window.addEventListener('dr-tour', f); return () => window.removeEventListener('dr-tour', f)
  }, [])
  if (pathLegal) return <><Brand /><Legal page={pathLegal} onBack={() => setPathLegal(null)} onOpen={setPathLegal} /></>
  if (session === undefined) return null
  if (!session) return <Login />
  if (legal) return <><Brand /><Legal page={legal} onBack={() => setLegal(null)} onOpen={setLegal} /></>
  if (view === 'account') return <><Brand /><Account onBack={() => setView(null)} /></>
  if (view === 'reco') return <><Brand /><Recos onBack={() => setView(null)} /></>
  if (editing) return <><Brand /><AddScreening initial={editing} onClose={(saved) => { setEditing(null); if (saved) setVersion((v) => v + 1) }} /></>
  if (adding) return <><Brand /><AddScreening onClose={(saved) => { setAdding(false); if (saved) { setVersion((v) => v + 1); supabase.from('screenings').select('id', { count: 'exact', head: true }).then(({ count }) => { if (count === 1) setReward(true) }) } }} /></>
  return (
    <div className="app">
      {install && <InstallGuide first onClose={() => { setInstall(false); if (tourEligible(session?.user?.created_at)) setTour(true) }} />}
      {reward && <Reward onClose={() => setReward(false)} onStats={() => { setReward(false); setTab('stats') }} />}
      {tour && !install && <Tour onTab={setTab} onClose={() => setTour(false)} />}
      <Brand onAccount={() => setView('account')} />
      <main>
        {tab === 'seances' && <History key={version} onAccount={() => setView('account')} onEdit={setEditing} onReco={() => setView('reco')} onAdd={() => setAdding(true)} />}
        {tab === 'stats' && <Stats key={version} onAdd={() => setAdding(true)} />}
        {tab === 'badges' && <Badges key={version} />}
        {tab === 'recap' && <Recap />}
        <LegalFooter onOpen={setLegal} />
      </main>
      <nav className="nav">
        {TABS.map(([id, label]) => id === 'add'
          ? <button key={id} className="plus" onClick={() => setAdding(true)} aria-label="Ajouter une séance">+</button>
          : <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{ICONS[id]}<span>{label}</span></button>)}
      </nav>
    </div>
  )
}
