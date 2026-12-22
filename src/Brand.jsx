export default function Brand({ onAccount }) {
  return (
    <>
    <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Aller au contenu</a>
    <div className="brand">
      <img src="/logo-ticket-mini.png" alt="Dernier Rang" width="160" height="38" />
      {onAccount && (
        <button className="acct" onClick={onAccount} aria-label="Mon compte">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
        </button>
      )}
    </div>
    </>
  )
}
