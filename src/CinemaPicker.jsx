import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export default function CinemaPicker({ value, onChange }) {
  const [name, setName] = useState('')
  const [recent, setRecent] = useState([])
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!value) { setName(''); return }
    supabase.from('cinemas').select('name').eq('id', value).maybeSingle().then(({ data }) => setName(data?.name || ''))
  }, [value])
  useEffect(() => {
    supabase.from('screenings').select('cinema_id, cinemas(name)').not('cinema_id', 'is', null).order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => {
        const seen = {}
        ;(data || []).forEach((r) => { if (r.cinemas?.name) seen[r.cinema_id] = r.cinemas.name })
        setRecent(Object.entries(seen).slice(0, 5))
      })
  }, [])
  useEffect(() => {
    if (norm(q).length < 2) { setRes([]); return }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('cinemas_ref').select('osm_id,name,marque,com_nom,lat,lon').ilike('search', `%${norm(q)}%`).limit(8)
      setRes(data || [])
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const pick = async (r) => {
    setBusy(true)
    const label = r.com_nom ? `${r.name} · ${r.com_nom}` : r.name
    let { data: ex } = await supabase.from('cinemas').select('id').eq('osm_id', r.osm_id).maybeSingle()
    if (!ex) {
      const { data, error } = await supabase.from('cinemas').insert({ name: label, city: r.com_nom, osm_id: r.osm_id, lat: r.lat, lon: r.lon }).select('id').single()
      if (error) ({ data: ex } = await supabase.from('cinemas').select('id').eq('osm_id', r.osm_id).maybeSingle())
      else ex = data
    }
    setBusy(false)
    if (ex) { setQ(''); setRes([]); onChange(ex.id) }
  }

  return (
    <div className="picker">
      {value ? (
        <div className="picked"><b>{name || '…'}</b><button type="button" className="link" onClick={() => onChange('')}>Changer</button></div>
      ) : (
        <>
          {recent.length > 0 && <div className="chips">{recent.map(([id, n]) => <button type="button" key={id} className="chip" onClick={() => onChange(id)}>{n}</button>)}</div>}
          <input aria-label="Rechercher un cinéma" autoComplete="off" placeholder="Rechercher un cinéma (nom ou ville)" value={q} onChange={(e) => setQ(e.target.value)} />
          {res.map((r) => <button type="button" key={r.osm_id} className="res" disabled={busy} onClick={() => pick(r)}>{r.name} <small>{[r.marque, r.com_nom].filter(Boolean).join(' · ')}</small></button>)}
          {norm(q).length >= 2 && res.length === 0 && <p className="small">Aucun résultat. Essaie le nom de la ville ou de l'enseigne.</p>}
        </>
      )}
    </div>
  )
}
