const T = 'https://api.themoviedb.org/3'
const K = import.meta.env.VITE_TMDB_KEY
const get = async (p, q = '') => (await fetch(`${T}${p}?api_key=${K}&language=fr-FR${q}`)).json()
let cache = null

export async function getRecos(rows) {
  const key = rows.length + ':' + (rows[0]?.id || '')
  if (cache && cache.key === key) return cache.data
  const [np, up, gl] = await Promise.all([get('/movie/now_playing', '&region=FR'), get('/movie/upcoming', '&region=FR'), get('/genre/movie/list')])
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
    return { ...m, genres: gs, score: known ? aff + (m.vote_average || 0) / 40 : (m.popularity || 0), reason: known && hit.length ? `Dans tes genres : ${hit.join(', ')}` : null }
  }
  const pool = (np.results || []).filter((m) => !seen.has(m.id) && m.poster_path).map(dec)
  const picks = [...pool].sort((a, b) => b.score - a.score).slice(0, 6)
  const ids = new Set(picks.map((m) => m.id))
  const fresh = known ? pool.filter((m) => !ids.has(m.id) && m.vote_average >= 6 && m.genres.some((g) => !w[g])).sort((a, b) => b.vote_average - a.vote_average)[0] : null
  const upcoming = (up.results || []).filter((m) => !seen.has(m.id) && m.poster_path).map(dec).sort((a, b) => b.score - a.score).slice(0, 4)
  const data = { picks, upcoming, known, side: fresh ? { ...fresh, newGenre: fresh.genres.find((g) => !w[g]) } : null }
  cache = { key, data }
  return data
}
