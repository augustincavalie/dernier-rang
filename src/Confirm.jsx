import Modal from './Modal'

// Fenêtre de confirmation aux couleurs de l'appli (remplace les fenêtres grises du navigateur).
export default function Confirm({ title, name, text, keep, yes, busy, error, onKeep, onYes }) {
  return (
    <Modal title={title} onClose={() => !busy && onKeep()}>
      {name && <p className="lg"><b className="cf-name">{name}</b></p>}
      {text && <p className="lg">{text}</p>}
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn pink" disabled={busy} onClick={onKeep}>{keep}</button>
      <button className="btn danger" disabled={busy} onClick={onYes}>{busy ? 'Suppression…' : yes}</button>
    </Modal>
  )
}
