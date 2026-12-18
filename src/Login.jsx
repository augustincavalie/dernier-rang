import { useState } from 'react'
import { supabase } from './supabase'
import Legal, { LegalFooter } from './Legal'

const GOOGLE_ENABLED = import.meta.env.VITE_GOOGLE_ENABLED === 'true' // activé dans Vercel quand Google est configuré
const friendly = (m = '') => /rate|limit|too many/i.test(m) ? 'Trop de tentatives. Réessaie dans quelques minutes.'
  : /invalid|expired|token/i.test(m) ? 'Code invalide ou expiré. Demande un nouveau lien.'
  : "Impossible d'envoyer l'e-mail pour le moment. Réessaie dans un instant."

export default function Login() {
  const [legal, setLegal] = useState(null)
  const [age, setAge] = useState(false)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [msg, setMsg] = useState('')
  const google = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
  const send = async () => { setMsg(''); const { error } = await supabase.auth.signInWithOtp({ email }); if (error) { console.error(error); setMsg(friendly(error.message)) } else setSent(true) }
  const verify = async () => { setMsg(''); const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' }); if (error) { console.error(error); setMsg(friendly(error.message)) } }
  if (legal) return <Legal page={legal} onBack={() => setLegal(null)} onOpen={setLegal} />
  return (
    <div className="login">
      <img className="logo-img" src="/logo-ticket.png" alt="Dernier Rang" />
      <p className="tag">Tes séances. Tes stats. Ton récap.</p>
      <p className="small">Dernier Rang est une application gratuite pour recenser tes séances de cinéma : où, quand, avec qui et à quel prix. Tu obtiens des statistiques, des badges, des recommandations et, plus tard, un récap de ton année.</p>
      {GOOGLE_ENABLED && <><button className="btn white" onClick={google} disabled={!age}>Continuer avec Google</button><div className="or">ou</div></>}
      {!sent ? (
        <><input type="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn pink" onClick={send} disabled={!email || !age}>Recevoir mon lien de connexion</button></>
      ) : (
        <><p>Un e-mail t'a été envoyé. Ouvre-le et clique sur le lien pour te connecter.</p>
          <p className="small">Si ton e-mail contient un code à la place, saisis-le ici :</p>
          <input inputMode="numeric" placeholder="Code (facultatif)" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn pink" onClick={verify} disabled={!code}>Valider le code</button>
          <button className="link" onClick={() => { setSent(false); setMsg('') }}>Changer d'adresse e-mail</button></>
      )}
      {msg && <p className="err">{msg}</p>}
      <label className="agree"><input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} /><span>J'ai 15 ans ou plus et j'accepte les <button className="link" onClick={() => setLegal('terms')}>conditions</button> et la <button className="link" onClick={() => setLegal('privacy')}>politique de confidentialité</button>.</span></label>
      <p className="small">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <LegalFooter onOpen={setLegal} />
    </div>
  )
}
