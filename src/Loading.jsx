// Écran d’attente ou d’échec d’une page (au lieu d’un écran vide)
export default function Loading({ error, onRetry }) {
  return (
    <div className="page">
      {error
        ? <><p className="err box" role="alert">Impossible de charger tes données pour le moment. Vérifie ta connexion puis réessaie.</p><button className="btn pink" onClick={onRetry}>Réessayer</button></>
        : <p className="empty" role="status">Chargement…</p>}
    </div>
  )
}
