const T = 'https://api.themoviedb.org/3'
const K = import.meta.env.VITE_TMDB_KEY
const get = async (p, q = '') => (await fetch(`${T}${p}?api_key=${K}&language=fr-FR${q}`, { cache: 'no-store' })).json()
let cache = null
const MAX_AGE_DAYS = 35 // au-delà de 5 semaines depuis la sortie, un film n'est plus proposé « à l'affiche » (la plupart ne sont plus en salle)

export async function getRecos(rows) {
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }) // AAAA-MM-JJ, heure de Paris
  const key = `${day}:${rows.length}:${rows[0]?.id || ''}`
  if (cache && cache.key === key) return cache.data
  const [np, up, gl] = await Promise.all([
    Promise.all([1, 2, 3].map((p) => get('/movie/now_playing', `&region=FR&page=${p}`))),
    Promise.all([1, 2].map((p) => get('/movie/upcoming', `&region=FR&page=${p}`))),
    get('/genre/movie/list'),
  ])
  const uniq = (pages) => { const m = new Map(); pages.flatMap((x) => x.results || []).forEach((f) => m.set(f.id, f)); return [...m.values()] }
  const nowAll = uniq(np), upAll = uniq(up)
  const oldest = new Date(new Date(day + 'T12:00:00Z').getTime() - MAX_AGE_DAYS * 864e5).toISOString().slice(0, 10)
  const released = (m) => !!m.release_date && m.release_date <= day && m.release_date >= oldest // sorti, et pas depuis trop longtemps
  const comingUp = (m) => !!m.release_date && m.release_date > day        // pas encore sorti
  const nowList = nowAll.filter(released)
  const upList = uniq([{ results: upAll.filter(comingUp) }, { results: nowAll.filter(comingUp) }]) // avant-premières de l'affiche incluses
  const maxPop = Math.max(1, ...nowList.map((m) => m.popularity || 0))
  const names = Object.fromEntries((gl.genres || []).map((g) => [g.id, g.name]))
  const seen = new Set(rows.map((r) => r.tmdb_id))
  const known = rows.length >= 5
  const w = {}
  rows.forEach((r) => { const k = r.rating ? Math.max(0.3, 1 + (r.rating - 6) / 5) : 1; (r.genres || []).forEach((g) => { w[g] = (w[g] || 0) + k }) })
  const total = Object.values(w).reduce((a, b) => a + b, 0) || 1
  const mine = Object.entries(w).sort((a, b) => b[1] - a[1]).map(([g]) => g).slice(0, 3)
  const dec = (m) => {
    const gs = (m.genre_ids || []).map((i) => names[i]).filter(Boolean)
    const hit = gs.filter((g) => mine.includes(g))
    const aff = gs.reduce((s, g) => s + (w[g] || 0) / total, 0)
    const pop = (m.popularity || 0) / maxPop
    return { ...m, genres: gs, score: known ? aff + (m.vote_average || 0) / 40 + 0.12 * pop : (m.popularity || 0), reason: known && hit.length ? `Dans tes genres : ${hit.join(', ')}` : null }
  }
  const pool = nowList.filter((m) => !seen.has(m.id) && m.poster_path).map(dec)
  const picks = [...pool].sort((a, b) => b.score - a.score).slice(0, 6)
  const ids = new Set(picks.map((m) => m.id))
  const fresh = known ? pool.filter((m) => !ids.has(m.id) && m.vote_average >= 6 && m.genres.some((g) => !w[g])).sort((a, b) => b.vote_average - a.vote_average)[0] : null
  const upcoming = upList.filter((m) => !seen.has(m.id) && m.poster_path && !nowList.some((n) => n.id === m.id)).map(dec).sort((a, b) => b.score - a.score).slice(0, 4)
  const data = { picks, upcoming, known, side: fresh ? { ...fresh, newGenre: fresh.genres.find((g) => !w[g]) } : null }
  cache = { key, data }
  return data
}
