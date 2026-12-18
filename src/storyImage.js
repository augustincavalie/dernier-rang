// Génère l'image de story (1080×1920) d'un mois terminé, côté navigateur.
const W = 1080, H = 1920
const CY = '#19E3FF', MG = '#FF2E93', WH = '#ffffff', GR = '#aaacc8', CARD = '#161628', LINE = '#34365a'

const rr = (c, x, y, w, h, r, fill, stroke) => {
  c.beginPath(); c.roundRect(x, y, w, h, r)
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke() }
}
const txt = (c, t, x, y, font, color, align = 'left', maxW) => {
  c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'
  if (maxW) { // réduit la police si le texte déborde
    const size = +font.match(/(\d+)px/)[1]; let s = size
    while (s > 24 && c.measureText(t).width > maxW) { s -= 2; c.font = font.replace(/\d+px/, s + 'px') }
  }
  c.fillText(t, x, y)
}
const spaced = (c, t, x, y, font, color, gap) => {
  c.font = font; c.fillStyle = color; c.textAlign = 'left'
  let xx = x; for (const ch of t) { c.fillText(ch, xx, y); xx += c.measureText(ch).width + gap }
}
const spacedCenter = (c, t, y, font, color, gap) => {
  c.font = font; let w = 0; for (const ch of t) w += c.measureText(ch).width + gap
  spaced(c, t, (W - w + gap) / 2, y, font, color, gap)
}
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })

// d : { monthLabel, n, hoursText, spent, perSession, avg, avgRuntime, topCinema, topCountry, topDirector, topActor, genres:[[nom,%]], days:[7] }
export async function makeStory(d) {
  try { await Promise.all(['72px Anton', '28px Poppins', '600 28px Poppins', '700 28px Poppins'].map((f) => document.fonts.load(f))) } catch (e) { /* polices système */ }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const c = cv.getContext('2d')
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0a34'); g.addColorStop(1, '#0a0a12')
  c.fillStyle = g; c.fillRect(0, 0, W, H)

  const logo = await img('/logo-ticket.png')
  if (logo) { const lw = 420, lh = logo.height * lw / logo.width; c.save(); c.beginPath(); c.roundRect((W - lw) / 2, 40, lw, lh, 30); c.clip(); c.drawImage(logo, (W - lw) / 2, 40, lw, lh); c.restore() }
  spacedCenter(c, 'MES STATS DU MOIS', 292, '700 30px Poppins, sans-serif', CY, 8)
  txt(c, d.monthLabel.toUpperCase(), W / 2, 415, '130px Anton, Impact, sans-serif', WH, 'center', 940)

  rr(c, 60, 430, 960, 260, 40, CARD, LINE)
  c.save(); c.shadowColor = MG; c.shadowBlur = 36
  txt(c, String(d.n), 200, 640, '230px Anton, Impact, sans-serif', '#ffd7eb'); c.restore()
  c.font = '230px Anton, Impact, sans-serif'
  const tx = Math.max(350, 200 + c.measureText(String(d.n)).width + 40)
  txt(c, d.n > 1 ? 'séances' : 'séance', tx, 560, '700 60px Poppins, sans-serif', WH, 'left', 1020 - tx)
  txt(c, `${d.hoursText} en salle`, tx, 625, '500 38px Poppins, sans-serif', GR, 'left', 1020 - tx)

  const caps = [
    ['DÉPENSÉ', d.spent, WH], ['COÛT / SÉANCE', d.perSession, MG],
    ['NOTE MOYENNE', d.avg, WH], ['DURÉE MOYENNE', d.avgRuntime, CY],
    ['SALLE N°1', d.topCinema, WH], ['PAYS N°1', d.topCountry, WH],
    ['RÉALISATEUR N°1', d.topDirector, WH], ['ACTEUR N°1', d.topActor, MG],
  ]
  caps.forEach(([l, v, col], i) => {
    const x = 60 + (i % 2) * 490, y = 712 + Math.floor(i / 2) * 130
    rr(c, x, y, 470, 116, 30, CARD, LINE)
    spaced(c, l, x + 32, y + 40, '500 21px Poppins, sans-serif', GR, 3)
    txt(c, v, x + 32, y + 96, '50px Anton, Impact, sans-serif', col, 'left', 406)
  })

  rr(c, 60, 1245, 960, 300, 40, CARD, LINE)
  txt(c, 'Genres', 95, 1298, '700 32px Poppins, sans-serif', WH)
  d.genres.slice(0, 4).forEach(([name, p], i) => {
    const y = 1355 + i * 52
    txt(c, name, 95, y, '500 28px Poppins, sans-serif', WH, 'left', 225)
    rr(c, 330, y - 24, 550, 22, 11, '#282a46')
    rr(c, 330, y - 24, Math.max(22, 550 * p / 100), 22, 11, i === 0 ? MG : CY)
    txt(c, `${p} %`, 985, y, '500 28px Poppins, sans-serif', GR, 'right')
  })

  rr(c, 60, 1570, 960, 210, 40, CARD, LINE)
  txt(c, 'Séances par jour', 95, 1625, '700 32px Poppins, sans-serif', WH)
  const mx = Math.max(1, ...d.days)
  'LMMJVSD'.split('').forEach((l, i) => {
    const x = 120 + i * 120, v = d.days[i]
    if (v) { const h = Math.max(20, v / mx * 68); rr(c, x, 1740 - h, 64, h, 12, v === mx && mx > 1 ? MG : CY) }
    txt(c, l, x + 32, 1768, '500 24px Poppins, sans-serif', GR, 'center')
  })
  txt(c, 'dernier-rang.fr', W / 2, 1850, '500 28px Poppins, sans-serif', '#6e708c', 'center')

  return new Promise((ok) => cv.toBlob(ok, 'image/png'))
}

export async function shareStory(blob, name) {
  const file = new File([blob], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return } catch (e) { if (e?.name === 'AbortError') return }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
}
