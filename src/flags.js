// Indicateurs « déjà vu » rangés par compte (et non par appareil) : un nouveau compte sur le même téléphone revoit le guide.
const LAUNCH = '2026-12-18T12:00:00Z' // mise en ligne du tutoriel : les comptes plus anciens ne le reçoivent pas
let uid = 'anon'
export const setFlagUser = (id) => { uid = id || 'anon' }
export const flagGet = (k) => { try { return localStorage.getItem(`${k}:${uid}`) === '1' } catch { return false } }
export const flagSet = (k) => { try { localStorage.setItem(`${k}:${uid}`, '1') } catch { /* ignoré */ } }
// Ancien indicateur global : n'est pris en compte que pour les comptes créés avant la mise en ligne.
export const legacyGet = (k, created) => { try { return !!created && created < LAUNCH && localStorage.getItem(k) === '1' } catch { return false } }
export const isAfterLaunch = (created) => !!created && created >= LAUNCH
