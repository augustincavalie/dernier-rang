import { useState } from 'react'
import { supabase } from './supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [msg, setMsg] = useState('')
  const google = () => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
  const send = async () => { const { error } = await supabase.auth.signInWithOtp({ email }); error ? setMsg(error.message) : setSent(true) }
  const verify = async () => { const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' }); if (error) setMsg(error.message) }
  return (
    <div className="login">
      <div className="logo"><span className="cy">DERNIER</span><span className="mg">RANG</span></div>
      <p className="tag">Tes séances. Tes stats. Ton récap.</p>
      <button className="btn white" onClick={google}>Continuer avec Google</button>
      <div className="or">ou</div>
      {!sent
        ? <><input type="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn pink" onClick={send} disabled={!email}>Recevoir mon code</button></>
        : <><input inputMode="numeric" placeholder="Code reçu par e-mail" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn pink" onClick={verify} disabled={!code}>Se connecter</button></>}
      {msg && <p className="err">{msg}</p>}
      <p className="small">Pas de mot de passe : on t'envoie un code par e-mail.</p>
      <p className="small">En continuant, tu acceptes les conditions d'utilisation et la politique de confidentialité.</p>
      <p className="small">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </div>
  )
}
