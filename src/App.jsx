import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login'
import History from './History'
import Stats from './Stats'
import AddScreening from './AddScreening'
import Account from './Account'
import Recos from './Recos'
import Brand from './Brand'
import Badges from './Badges'
import Recap from './Recap'
import Legal, { LegalFooter } from './Legal'

const TABS = [['seances', 'Séances'], ['stats', 'Stats'], ['add', ''], ['badges', 'Badges'], ['recap', 'Récap']]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState('seances')
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  const [view, setView] = useState(null)
  const [editing, setEditing] = useState(null)
  const [legal, setLegal] = useState(null)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return null
  if (!session) return <Login />
  if (legal) return <><Brand /><Legal page={legal} onBack={() => setLegal(null)} onOpen={setLegal} /></>
  if (view === 'account') return <><Brand /><Account onBack={() => setView(null)} /></>
  if (view === 'reco') return <><Brand /><Recos onBack={() => setView(null)} /></>
  if (editing) return <><Brand /><AddScreening initial={editing} onClose={(saved) => { setEditing(null); if (saved) setVersion((v) => v + 1) }} /></>
  if (adding) return <><Brand /><AddScreening onClose={(saved) => { setAdding(false); if (saved) setVersion((v) => v + 1) }} /></>
  return (
    <div className="app">
      <Brand />
      <main>
        {tab === 'seances' && <History key={version} onAccount={() => setView('account')} onEdit={setEditing} onReco={() => setView('reco')} />}
        {tab === 'stats' && <Stats key={version} />}
        {tab === 'badges' && <Badges key={version} />}
        {tab === 'recap' && <Recap />}
        <LegalFooter onOpen={setLegal} />
      </main>
      <nav className="nav">
        {TABS.map(([id, label]) => id === 'add'
          ? <button key={id} className="plus" onClick={() => setAdding(true)} aria-label="Ajouter une séance">+</button>
          : <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
    </div>
  )
}
