import { useState } from 'react'
import { supabase } from './supabase'

const GOOGLE_ENABLED = import.meta.env.VITE_GOOGLE_ENABLED === 'true' // activé dans Vercel quand Google est configuré
const friendly = (m = '') => /rate|limit|too many/i.test(m) ? 'Trop de tentatives. Réessaie dans quelques minutes.'
  : /invalid|expired|token/i.test(m) ? 'Code invalide ou expiré. Demande un nouveau lien.'
  : "Impossible d'envoyer l'e-mail pour le moment. Réessaie dans un instant."

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [msg, setMsg] = useState('')
  const google = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
  const send = async () => { setMsg(''); const { error } = await supabase.auth.signInWithOtp({ email }); if (error) { console.error(error); setMsg(friendly(error.message)) } else setSent(true) }
  const verify = async () => { setMsg(''); const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' }); if (error) { console.error(error); setMsg(friendly(error.message)) } }
  return (
    <div className="login">
      <img className="logo-img" src="/logo-ticket.png" alt="Dernier Rang" />
      <p className="tag">Tes séances. Tes stats. Ton récap.</p>
      {GOOGLE_ENABLED && <><button className="btn white" onClick={google}>Continuer avec Google</button><div className="or">ou</div></>}
      {!sent ? (
        <><input type="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn pink" onClick={send} disabled={!email}>Recevoir mon lien de connexion</button></>
      ) : (
        <><p>Un e-mail t'a été envoyé. Ouvre-le et clique sur le lien pour te connecter.</p>
          <p className="small">Si ton e-mail contient un code à la place, saisis-le ici :</p>
          <input inputMode="numeric" placeholder="Code (facultatif)" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn pink" onClick={verify} disabled={!code}>Valider le code</button>
          <button className="link" onClick={() => { setSent(false); setMsg('') }}>Changer d'adresse e-mail</button></>
      )}
      {msg && <p className="err">{msg}</p>}
      <p className="small">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </div>
  )
}
