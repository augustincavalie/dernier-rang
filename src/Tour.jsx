import { useLayoutEffect, useRef, useState } from 'react'
import { flagGet, flagSet } from './flags'
import { useDialog } from './dialog'

// Petit tutoriel à la première ouverture : écrans « comme dans un jeu », on peut passer à tout moment.
const KEY = 'dr-tour-done'
export const tourSeen = () => flagGet(KEY)
const markSeen = () => flagSet(KEY)

const STEPS = [
  { tab: 'seances', logo: true, title: 'Bienvenue sur Dernier Rang', text: "Ton carnet de séances de cinéma. Tu ajoutes tes films avec le bouton +, et l’appli te donne des stats, des badges et un récap. On fait un petit tour ?" },
  { tab: 'seances', target: '.nav button:nth-child(1)', title: 'Tes séances', text: "Ton carnet : toutes tes séances, mois par mois. Touche une séance pour voir le détail, glisse-la vers la gauche pour la supprimer." },
  { tab: 'toi', target: '.nav button:nth-child(2)', title: 'Pour toi', text: "Les films à l’affiche et bientôt en salle qui correspondent à tes goûts. Plus tu ajoutes de séances, plus c’est précis." },
  { tab: 'seances', target: '.nav .plus', title: 'Le bouton +', text: "C’est ici que tu ajoutes une séance : le film, le cinéma, la date et, si tu veux, le prix et une note. Pas besoin de le faire maintenant." },
  { tab: 'stats', target: '.nav button:nth-child(4)', title: 'Tes stats', text: "Séances du mois, temps passé en salle, genres, cinémas… Tu peux aussi partager ton mois en story. Ton récap de fin d’année t’attend en bas de la page." },
  { tab: 'badges', target: '.nav button:nth-child(5)', title: 'Tes badges', text: "Plus tu vas au cinéma, plus tu en débloques. Chaque badge te montre où tu en es." },
  { tab: 'seances', target: '.start-card', needs: 'start', title: 'Voilà comment bien démarrer', text: "Ton cinéma habituel, ton abonnement, l’écran d’accueil et les notifications. Ensuite, tu ajoutes ta première séance quand tu veux." },
]

export default function Tour({ onTab, onClose }) {
  const [i, setI] = useState(0)
  const hasStart = useRef(false) // l’étape « profil » n’est gardée que si la carte « Bien démarrer » existe
  if (window.drStartVisible) hasStart.current = true
  const list = hasStart.current ? STEPS : STEPS.filter((x) => x.needs !== 'start')
  const [rect, setRect] = useState(null)
  const s = list[i], last = i === list.length - 1
  const finish = () => { markSeen(); onTab('seances'); onClose() }
  const box = useRef(null)
  useDialog(box, finish)
  useLayoutEffect(() => {
    onTab(s.tab)
    const measure = () => {
      const el = s.target && document.querySelector(s.target)
      if (!el) return setRect(null)
      const r = el.getBoundingClientRect(); setRect({ x: r.left, y: r.top, w: r.width, h: r.height })
    }
    measure(); const t = setTimeout(measure, 60), t2 = setTimeout(measure, 350)
    window.addEventListener('resize', measure)
    return () => { clearTimeout(t); clearTimeout(t2); window.removeEventListener('resize', measure) }
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const pad = s.target === '.nav .plus' ? 8 : 4
  const low = !!rect && rect.y < window.innerHeight / 2 && rect.y + rect.h + 330 > window.innerHeight
  return (
    <div className="tour" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Tutoriel">
      {rect ? <div className="tour-spot" style={{ left: rect.x - pad, top: rect.y - pad, width: rect.w + 2 * pad, height: (low ? Math.max(120, window.innerHeight - 330 - rect.y) : rect.h) + 2 * pad, borderRadius: s.target === '.nav .plus' ? '50%' : 18 }} /> : <div className="tour-dim" />}
      <div className={'tour-card' + (rect ? '' : ' mid')} style={rect && low ? { top: 'auto', bottom: 'calc(12px + env(safe-area-inset-bottom))' } : rect && rect.y < window.innerHeight / 2 ? { top: rect.y + rect.h + pad + 18 } : undefined}>
        <button className="link tour-skip" onClick={finish}>Passer le tutoriel</button>
        {s.logo && <img className="tour-logo" src="/logo-ticket.png" alt="Dernier Rang" />}
        <h1>{s.title}</h1>
        <p>{s.text}</p>
        <div className="tour-dots" aria-hidden="true">{list.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <div className="tour-btns">
          {i > 0 && <button className="btn out" onClick={() => setI(i - 1)}>Retour</button>}
          <button className="btn pink" onClick={() => last ? finish() : setI(i + 1)}>{last ? "C’est parti !" : 'Suivant'}</button>
        </div>
      </div>
    </div>
  )
}
