import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Legal, { LegalFooter } from './Legal'

const GOOGLE_ENABLED = import.meta.env.VITE_GOOGLE_ENABLED === 'true' // activé dans Vercel quand Google est configuré
const friendly = (m = '') => /rate|limit|too many/i.test(m) ? 'Trop de tentatives. Réessaie dans quelques minutes.'
  : /invalid|expired|token/i.test(m) ? 'Code invalide ou expiré. Demande un nouveau lien.'
  : "Impossible d’envoyer l’e-mail pour le moment. Réessaie dans un instant."

export default function Login() {
  const [legal, setLegal] = useState(null)
  const [age, setAge] = useState(false)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [msg, setMsg] = useState('')
  const [gmsg, setGmsg] = useState('')
  useEffect(() => { // retour d’un refus / échec chez Google : on l’explique au lieu de rester muet
    const q = new URLSearchParams(window.location.search + '&' + window.location.hash.slice(1))
    if (q.get('error') || q.get('error_description')) { setGmsg('La connexion avec Google a échoué. Réessaie, ou utilise ton adresse e-mail ci-dessous.'); window.history.replaceState(null, '', window.location.pathname) }
  }, [])
  const google = async () => { setGmsg(''); setMsg(''); const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }); if (error) { console.error(error); setGmsg('Connexion Google impossible pour le moment. Réessaie, ou utilise ton adresse e-mail ci-dessous.') } }
  const needAge = () => { if (age) return false; setMsg('Coche la case ci-dessus (15 ans ou plus et conditions) pour continuer.'); return true }
  const send = async () => { setMsg(''); setGmsg(''); if (needAge()) return; if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setMsg('Entre une adresse e-mail valide.'); return } const { error } = await supabase.auth.signInWithOtp({ email: email.trim() }); if (error) { console.error(error); setMsg(friendly(error.message)) } else setSent(true) }
  const verify = async () => { setMsg(''); const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' }); if (error) { console.error(error); setMsg(friendly(error.message)) } }
  if (legal) return <Legal page={legal} onBack={() => setLegal(null)} onOpen={setLegal} />
  return (
    <main className="login" id="main">
      <img className="logo-img" src="/logo-ticket.png" alt="Dernier Rang" width="1000" height="443" />
      <p className="tag">Tes séances. Tes stats. Ton récap.</p>
      <p className="small">Dernier Rang est une application gratuite pour recenser tes séances de cinéma : où, quand, avec qui et à quel prix. Tu obtiens des statistiques, des badges, des recommandations et, plus tard, un récap de ton année.</p>
      {GOOGLE_ENABLED && <><button className="btn gbtn" onClick={google}><svg className="gl" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continuer avec Google</span></button>{gmsg && <p className="err" role="alert">{gmsg}</p>}<p className="small">En continuant avec Google, tu acceptes les <button className="link" onClick={() => setLegal('terms')}>conditions</button> et la <button className="link" onClick={() => setLegal('privacy')}>politique de confidentialité</button>.</p><div className="or">ou</div></>}
      {!sent ? (
        <><label className="lbl" htmlFor="l-email">ADRESSE E-MAIL</label><input id="l-email" name="email" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="agree"><input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} /><span>J’ai 15 ans ou plus et j’accepte les <button className="link" onClick={() => setLegal('terms')}>conditions</button> et la <button className="link" onClick={() => setLegal('privacy')}>politique de confidentialité</button>.</span></label>
          <button className="btn pink" onClick={send}>Recevoir mon code de connexion</button>{msg && <p className="err" role="alert">{msg}</p>}</>
      ) : (
        <><p>Un e-mail t’a été envoyé à <b>{email}</b>. Saisis ici le code qu’il contient :</p>
          <div className="otp-wrap">
            <input className="otp-in" inputMode="numeric" autoComplete="one-time-code" autoCorrect="off" spellCheck={false} maxLength={6} aria-label="Code à 6 chiffres" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            <div className="otp-boxes" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={'otp-box' + (code.length === i ? ' on' : '')}>{code[i] || ''}</span>)}</div>
          </div>
          <button className="btn pink" onClick={verify} disabled={code.length !== 6}>Valider le code</button>
          <p className="small">Tu peux aussi cliquer sur le bouton dans l’e-mail (si le lien s’ouvre dans Safari plutôt que dans l’application, utilise le code). Rien reçu ? Regarde dans tes courriers indésirables.</p>
          <button className="link" onClick={() => { setSent(false); setMsg('') }}>Changer d’adresse e-mail</button>{msg && <p className="err" role="alert">{msg}</p>}</>
      )}
      <p className="small">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <LegalFooter onOpen={setLegal} />
    </main>
  )
}
