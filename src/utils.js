// Dates « jour seul » (AAAA-MM-JJ) lues et écrites en heure locale, pour éviter le décalage d'un jour dû au fuseau (UTC).
const p2 = (n) => String(n).padStart(2, '0')
export const dayStr = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const todayLocal = () => dayStr(new Date())
export const parseDay = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d) }
const EUR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
export const eur = (x) => EUR.format(Number(x || 0))
