import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { FAMILIES } from './Badges'
import { pushSupported, currentSubscription, enablePush } from './push'

// Écran affiché une seule fois, juste après la toute première séance enregistrée.
export default function Reward({ onClose, onStats }) {
  const [row, setRow] = useState(null)
  const [canPush, setCanPush] = useState(false)
  const [pushMsg, setPushMsg] = useState('')
  const [pushOn, setPushOn] = useState(false)
  useEffect(() => {
    supabase.from('screenings').select('*').limit(1).then(({ data }) => setRow(data?.[0] || null))
    if (pushSupported() && Notification.permission !== 'denied') currentSubscription().then((s) => setCanPush(!s)).catch(() => {})
  }, [])
  if (!row) return null
  const rows = [row]
  const unlocked = FAMILIES.filter((f) => f.val(rows) >= f.levels[0])
  const habitue = FAMILIES.find((f) => f.n === 'Habitué')
  const activate = async () => {
    setPushMsg('')
    const r = await enablePush({ inactivity: true, recap: true, yearRecap: true })
    if (r.ok) setPushOn(true)
    else setPushMsg(r.reason === 'denied' ? "Les notifications sont bloquées pour l'app : tu pourras les activer plus tard dans Mon compte." : "Impossible de les activer pour l'instant. Tu pourras réessayer dans Mon compte.")
  }
  return (
    <div className="tour reward" role="dialog" aria-modal="true" aria-label="Première séance enregistrée">
      <div className="tour-dim" />
      <div className="tour-card mid">
        <div className="tour-emo">🎉</div>
        <h1>PREMIÈRE SÉANCE ENREGISTRÉE</h1>
        <p><b>{row.title}</b> ouvre ton carnet. Bravo, le plus dur est fait !</p>
        {unlocked.length > 0 && <div className="rw-box"><small>BADGE DÉBLOQUÉ</small>{unlocked.map((f) => <b key={f.n}>{f.e} {f.n}</b>)}</div>}
        {habitue && <div className="rw-box"><small>PROCHAIN BADGE : {habitue.e} {habitue.n.toUpperCase()}</small>
          <div className="prog"><i style={{ width: `${(1 / habitue.levels[0]) * 100}%` }} /></div>
          <small>1 / {habitue.levels[0]} séances</small></div>}
        <p className="small">Tes stats du mois sont déjà à jour : elles s'enrichissent à chaque séance.</p>
        {canPush && !pushOn && <div className="rw-box"><small>UN PETIT RAPPEL ?</small>
          <span>Ton récap du mois, et un coucou si tu oublies le cinéma. Une notification par semaine au maximum.</span>
          <button className="btn out" onClick={activate}>Activer les notifications</button>
          {pushMsg && <small className="err">{pushMsg}</small>}</div>}
        {pushOn && <div className="rw-box"><b>✓ Notifications activées</b></div>}
        <div className="tour-btns">
          <button className="btn out" onClick={onClose}>Continuer</button>
          <button className="btn pink" onClick={onStats}>Voir mes stats</button>
        </div>
      </div>
    </div>
  )
}
