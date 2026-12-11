export default function Modal({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <header><h1>{title}</h1><button className="x" onClick={onClose} aria-label="Fermer">✕</button></header>
        {children}
      </div>
    </div>
  )
}
