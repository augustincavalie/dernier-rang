import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login'
import History from './History'
import Stats from './Stats'
import AddScreening from './AddScreening'

const TABS = [['seances', 'Séances'], ['stats', 'Stats'], ['add', ''], ['badges', 'Badges'], ['recap', 'Récap']]

export default function App() {
  const [session, setSession] = useState(undefined)
  const [tab, setTab] = useState('seances')
  const [adding, setAdding] = useState(false)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return null
  if (!session) return <Login />
  if (adding) return <AddScreening onClose={(saved) => { setAdding(false); if (saved) setVersion((v) => v + 1) }} />
  return (
    <div className="app">
      <main>
        {tab === 'seances' && <History key={version} />}
        {tab === 'stats' && <Stats key={version} />}
        {(tab === 'badges' || tab === 'recap') && <div className="page soon"><h1>{tab === 'badges' ? 'BADGES' : 'RÉCAP'}</h1><p>Bientôt disponible.</p></div>}
      </main>
      <nav className="nav">
        {TABS.map(([id, label]) => id === 'add'
          ? <button key={id} className="plus" onClick={() => setAdding(true)} aria-label="Ajouter une séance">+</button>
          : <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
    </div>
  )
}
