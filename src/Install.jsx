import { useState } from 'react'
import Modal from './Modal'
import { flagGet, flagSet, legacyGet } from './flags'

// Android/Chrome propose parfois l'installation en un clic : on garde l'événement pour le bouton.
let deferred = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e })
}

export const isStandalone = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)
const detect = () => {
  const ua = navigator.userAgent || ''
  if (/Android/i.test(ua)) return 'android'
  return 'ios'
}
const SEEN = 'dr-install-seen'
export const installSeen = (created) => flagGet(SEEN) || legacyGet(SEEN, created)
export const markInstallSeen = () => flagSet(SEEN)

const SHARE = <svg className="ishare" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>

export default function InstallGuide({ onClose, first }) {
  const [os, setOs] = useState(detect)
  const [done, setDone] = useState(false)
  const install = async () => {
    if (!deferred) return
    deferred.prompt()
    const r = await deferred.userChoice
    deferred = null
    if (r?.outcome === 'accepted') setDone(true)
  }
  const close = () => { markInstallSeen(); onClose() }
  return (
    <Modal title="Installer l'app" onClose={close}>
      <p className="lg">{first ? 'Bienvenue ! ' : ''}Ajoute Dernier Rang à ton écran d'accueil : il s'ouvre comme une vraie app, en plein écran, sans barre de navigateur.</p>
      <div className="chips">
        <button type="button" className={'chip' + (os === 'ios' ? ' on' : '')} aria-pressed={os === 'ios'} onClick={() => setOs('ios')}>iPhone</button>
        <button type="button" className={'chip' + (os === 'android' ? ' on' : '')} aria-pressed={os === 'android'} onClick={() => setOs('android')}>Android</button>
      </div>
      {os === 'ios' ? (
        <ol className="isteps">
          <li><b>Ouvre www.dernier-rang.fr dans Safari.</b> Pas dans Snapchat, Instagram ou X : l'installation ne marche que depuis Safari.</li>
          <li>Appuie sur le bouton <b>Partager</b> {SHARE} (le carré avec une flèche vers le haut), en bas de l'écran.</li>
          <li>Fais défiler le menu et appuie sur <b>« Sur l'écran d'accueil »</b>.</li>
          <li>Appuie sur <b>« Ajouter »</b> en haut à droite. L'icône apparaît sur ton écran d'accueil.</li>
          <li>Ouvre l'app depuis cette icône. Tu devras te <b>reconnecter une fois</b> : c'est normal.</li>
        </ol>
      ) : (
        <>
          {deferred && !done && <button className="btn pink" onClick={install}>Installer maintenant</button>}
          {done && <p className="lg"><b>C'est installé !</b> Retrouve Dernier Rang sur ton écran d'accueil.</p>}
          <ol className="isteps">
            <li><b>Ouvre www.dernier-rang.fr dans Chrome.</b></li>
            <li>Appuie sur le menu <b>⋮</b> en haut à droite.</li>
            <li>Choisis <b>« Installer l'application »</b> (ou « Ajouter à l'écran d'accueil »).</li>
            <li>Confirme avec <b>« Installer »</b>. L'icône apparaît sur ton écran d'accueil.</li>
            <li>Ouvre l'app depuis cette icône. Tu devras te <b>reconnecter une fois</b> : c'est normal.</li>
          </ol>
        </>
      )}
      <button className={first ? 'btn out' : 'btn pink'} onClick={close}>{first ? 'Plus tard' : "J'ai compris"}</button>
      {first && <p className="small">Tu pourras retrouver ce guide dans Mon compte, rubrique Aide.</p>}
    </Modal>
  )
}
