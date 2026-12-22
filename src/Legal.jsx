import { useEffect } from 'react'
import { useStacked } from './nav'

const MAIL = 'contact@dernier-rang.fr'
const UPDATED = '23 décembre 2026'

const P = ({ children }) => <p className="lg">{children}</p>
const H = ({ children }) => <h3 className="lh">{children}</h3>

const PAGES = {
  about: { title: 'À propos', body: () => (<>
    <P>Dernier Rang est une application gratuite pour recenser tes séances de cinéma : tu notes où, quand, avec qui et à quel prix, et l'app te donne des statistiques, des badges, des recommandations et, plus tard, un récap de fin d'année.</P>
    <P>Ce n'est pas un site de critiques : les notes restent strictement personnelles et ne sont comparées à personne.</P>
    <P>Un contact ? <a href={`mailto:${MAIL}`}>{MAIL}</a></P></>) },

  mentions: { title: 'Mentions légales', body: () => (<>
    <H>Éditeur</H>
    <P>Le site Dernier Rang est édité par un particulier, personne physique, à titre non professionnel. Contact : <a href={`mailto:${MAIL}`}>{MAIL}</a>.</P>
    <P>Conformément à la loi, l'éditeur a communiqué son identité à l'hébergeur du site, qui peut la transmettre aux autorités sur demande.</P>
    <H>Hébergement du site</H>
    <P>Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Site : vercel.com (contact : vercel.com/contact).</P>
    <H>Hébergement des données</H>
    <P>Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513. Base de données hébergée dans l'Union européenne (région de Paris). Site : supabase.com</P>
    <H>Propriété intellectuelle</H>
    <P>Le nom, le logo et les textes de Dernier Rang appartiennent à l'éditeur. Les informations et affiches de films proviennent de TMDB ; les données de cinémas des contributeurs d'OpenStreetMap (voir Crédits).</P>
    <H>Responsabilité</H>
    <P>Les informations affichées (horaires, films à l'affiche, recommandations) sont données à titre indicatif. L'éditeur ne garantit pas leur exactitude.</P></>) },

  privacy: { title: 'Politique de confidentialité', body: () => (<>
    <P>Dernière mise à jour : {UPDATED}.</P>
    <H>Qui est responsable de tes données ?</H>
    <P>L'éditeur de Dernier Rang (un particulier, voir Mentions légales), joignable à <a href={`mailto:${MAIL}`}>{MAIL}</a>.</P>
    <H>Quelles données ?</H>
    <P>Ton adresse e-mail. Si tu te connectes avec Google, l'éditeur reçoit de Google uniquement ton adresse e-mail, ton nom et ta photo de profil (accès de base, rien d'autre) ; les séances que tu enregistres (film, date, heure, cinéma, langue, type de séance, prix, avec qui, note, notes écrites ; le champ « Avec qui » peut contenir le prénom d'une autre personne, il n'est visible que de toi) ; tes abonnements ; ton cinéma habituel. Rien d'autre : aucune publicité, aucun suivi de navigation.</P>
    <H>Pourquoi ? (finalités et base légale)</H>
    <P>Fournir le service : te connecter, enregistrer tes séances, calculer tes statistiques, badges et recommandations. Base légale : l'exécution du service que tu demandes.</P>
    <P>L'éditeur consulte aussi des totaux anonymes (nombre de comptes, de séances, d'abonnements, d'appareils avec notifications) pour améliorer l'application ; aucune séance ni adresse e-mail n'est lue à cette occasion. Base légale : l'intérêt légitime d'améliorer le service.</P>
    <P>Si tu écris à l'adresse de contact, ton message et ton adresse e-mail sont conservés le temps de te répondre.</P>
    <H>Combien de temps ?</H>
    <P>Tant que ton compte existe. Tu peux le supprimer à tout moment depuis Mon compte (bouton « Supprimer mon compte ») : tes séances, abonnements, préférences et ton adresse e-mail sont alors effacés de la base de données, immédiatement. Si tu t'es connecté avec Google, l'accès accordé à Dernier Rang peut aussi être retiré depuis ton compte Google.</P>
    <H>Qui y a accès ?</H>
    <P>Tes données ne sont ni vendues ni partagées. Elles sont traitées par des prestataires techniques : Supabase (base de données et connexion), Vercel (hébergement du site), Resend (envoi du code de connexion par e-mail, serveurs en Europe), OVHcloud (boîte e-mail de contact, en France) et Google Groupes (adresse d'assistance affichée par Google). Si tu choisis « Continuer avec Google », Google intervient pour te connecter, selon sa propre politique de confidentialité. Pour les recommandations et les fiches de films, l'application interroge TMDB depuis ton navigateur ; TMDB, qui fournit aussi les affiches, peut alors voir ton adresse IP et la recherche effectuée, mais pas ton compte. Les polices d'écriture sont hébergées sur le site : aucune n'est chargée depuis un service tiers.</P>
    <P>Notifications (facultatives, désactivées par défaut) : si tu les actives, un identifiant technique de ton appareil, fourni par ton navigateur, est enregistré avec ton compte pour t'envoyer au plus une notification par semaine (récap du mois, rappel après 10 jours sans séance, ou prévenir quand ton récap de fin d'année est prêt, selon les réglages que tu choisis). Elles transitent par le service de notification de ton système (Apple, Google ou Mozilla selon ton appareil). Tu peux les désactiver à tout moment dans Mon compte ; l'identifiant est alors supprimé.</P>
    <H>Transferts hors Union européenne</H>
    <P>Ces prestataires peuvent être situés ou traiter des données hors de l'Union européenne (notamment aux États-Unis, par exemple Vercel, Supabase, Google ou Resend). Ces transferts reposent sur des garanties prévues par le RGPD, comme les clauses contractuelles types de la Commission européenne.</P>
    <H>Tes droits</H>
    <P>Accès, rectification, effacement, limitation, opposition et portabilité. Tu peux exporter tes séances depuis Mon compte, ou écrire à <a href={`mailto:${MAIL}`}>{MAIL}</a>. Réponse sous un mois. Tu peux aussi saisir la CNIL (cnil.fr).</P>
    <H>Âge minimum</H>
    <P>Dernier Rang est réservé aux personnes de 15 ans et plus.</P>
    <H>Cookies</H>
    <P>Voir la page Cookies.</P></>) },

  terms: { title: "Conditions d'utilisation", body: () => (<>
    <P>Dernière mise à jour : {UPDATED}.</P>
    <H>Le service</H>
    <P>Dernier Rang est un service gratuit, fourni tel quel, sans garantie de disponibilité continue. Il peut évoluer ou s'arrêter ; dans ce cas, tu peux exporter tes données depuis Mon compte.</P>
    <H>Sauvegardes</H>
    <P>Le service ne propose pas de sauvegarde automatique de tes séances. L'éditeur te conseille d'exporter régulièrement tes données (Mon compte, puis Mes données). En cas d'incident technique, il peut ne pas être possible de les récupérer.</P>
    <H>Ton compte</H>
    <P>Tu dois avoir au moins 15 ans, fournir une adresse e-mail valide et ne pas utiliser le compte d'une autre personne. Tu es responsable de l'exactitude de ce que tu enregistres.</P>
    <H>Règles d'usage</H>
    <P>Tu t'engages à ne pas perturber le service, ne pas tenter d'accéder aux données d'autres utilisateurs et ne pas l'utiliser de façon illégale. Les notes et textes que tu écris sont privés.</P>
    <H>Règlement du site</H>
    <P>Il n'y a ni jeu-concours ni concours sur Dernier Rang : aucun règlement de jeu n'est donc nécessaire. Si un concours est organisé un jour, il aura son propre règlement.</P>
    <H>Droit applicable</H>
    <P>Les présentes conditions sont soumises au droit français.</P>
    <H>Suspension</H>
    <P>L'éditeur peut suspendre un compte en cas d'usage abusif.</P>
    <H>Contact</H>
    <P><a href={`mailto:${MAIL}`}>{MAIL}</a></P></>) },

  cookies: { title: 'Cookies', body: () => (<>
    <P>Dernier Rang n'utilise aucun cookie publicitaire ni de mesure d'audience.</P>
    <P>Seul un stockage technique, strictement nécessaire, est utilisé dans ton navigateur : il garde ta session de connexion et quelques préférences d'affichage. Il ne nécessite pas de consentement et ne te suit pas d'un site à l'autre.</P></>) },

  accessibility: { title: 'Accessibilité', body: () => (<>
    <P>L'éditeur essaie de rendre Dernier Rang utilisable par le plus grand nombre. Déjà en place : navigation au doigt et au clavier, fenêtres fermables avec la touche Échap, champs de formulaire nommés, boutons annoncés par les lecteurs d'écran, réduction des animations si ton appareil le demande, textes grisés au contraste renforcé. Limites connues : certains textes blancs sur fond rose ont un contraste juste, et certains graphiques sont décrits seulement par un résumé. L'application n'a pas encore fait l'objet d'un audit d'accessibilité et n'est pas déclarée conforme à un référentiel (RGAA).</P>
    <P>Une difficulté ? Écris à <a href={`mailto:${MAIL}`}>{MAIL}</a>, l'éditeur cherchera une solution.</P></>) },

  credits: { title: 'Crédits', body: () => (<>
    <div className="credit">
      <img src="/tmdb-logo.svg" alt="TMDB" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <P>This product uses the TMDB API but is not endorsed or certified by TMDB.</P>
      <P>Informations et affiches de films : <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>.</P>
    </div>
    <P>Cinémas : © les contributeurs d'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, données disponibles sous licence ODbL, via data.gouv.fr.</P>
    <P>Polices : Anton et Poppins (licence SIL Open Font License).</P></>) },
}

export const SLUGS = { about: 'a-propos', mentions: 'mentions-legales', privacy: 'confidentialite', terms: 'conditions', cookies: 'cookies', accessibility: 'accessibilite', credits: 'credits' }
export const PAGE_BY_SLUG = Object.fromEntries(Object.entries(SLUGS).map(([k, v]) => [v, k]))

export const LEGAL_LINKS = [['about', 'À propos'], ['mentions', 'Mentions légales'], ['privacy', 'Confidentialité'], ['terms', 'Conditions'], ['cookies', 'Cookies'], ['accessibility', 'Accessibilité'], ['credits', 'Crédits']]

export function LegalFooter({ onOpen }) {
  return (
    <div className="legal-foot">
      {LEGAL_LINKS.map(([k, t]) => <button key={k} className="link" onClick={() => onOpen(k)}>{t}</button>)}
      <button className="tmdb-mini" onClick={() => onOpen('credits')} aria-label="Données films : TMDB">
        <img src="/tmdb-logo.svg" alt="TMDB" onError={(e) => { e.currentTarget.parentElement.style.display = 'none' }} />
      </button>
    </div>
  )
}

export default function Legal({ page, onBack, onOpen }) {
  const p = PAGES[page]
  useEffect(() => { // l'adresse affiche la page ouverte ; à la fermeture on ne la touche que si elle est encore celle de cette page
    const slug = '/' + SLUGS[page]
    const st = window.history.state
    window.history.replaceState(st, '', slug)
    return () => { if (window.location.pathname === slug) window.history.replaceState(window.history.state, '', '/') }
  }, [page])
  return (
    <div className="page">
      <header><h1>{p.title.toUpperCase()}</h1><button className="pill" onClick={onBack}>Retour</button></header>
      {p.body()}
      <p className="lg small">Contact : {MAIL}</p>
      <LegalFooter onOpen={onOpen} />
    </div>
  )
}

export function LegalHome({ onBack }) {
  const [page, openPage, closePage] = useStacked()
  if (page) return <Legal page={page} onBack={closePage} onOpen={openPage} />
  return (
    <div className="page">
      <header><h1>INFOS LÉGALES</h1><button className="pill" onClick={onBack}>Retour</button></header>
      {LEGAL_LINKS.map(([k, t]) => <button key={k} className="btn white" onClick={() => openPage(k)}>{t}</button>)}
    </div>
  )
}
