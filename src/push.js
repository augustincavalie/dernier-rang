import { supabase } from './supabase'

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const b64ToBytes = (s) => {
  const p = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export const registerSW = () => {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
}

export async function currentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

// À appeler depuis un geste de l'utilisateur (toucher un bouton).
export async function enablePush(prefs) {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, reason: 'denied' }
  const { data: key, error: e1 } = await supabase.rpc('get_vapid_public_key')
  if (e1 || !key) return { ok: false, reason: 'config' }
  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) })
  const j = sub.toJSON()
  const { data: { user } } = await supabase.auth.getUser()
  const { error } = await supabase.from('push_subscriptions').upsert({
    user_id: user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
    notify_inactivity: prefs.inactivity, notify_recap: prefs.recap, notify_year_recap: prefs.yearRecap ?? true,
  }, { onConflict: 'endpoint' })
  return error ? { ok: false, reason: 'save' } : { ok: true }
}

export async function disablePush() {
  const sub = await currentSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe().catch(() => {})
}

export async function updatePrefs(prefs) {
  const sub = await currentSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').update({ notify_inactivity: prefs.inactivity, notify_recap: prefs.recap, notify_year_recap: prefs.yearRecap }).eq('endpoint', sub.endpoint)
}

export async function loadPrefs() {
  const sub = await currentSubscription()
  if (!sub) return null
  const { data } = await supabase.from('push_subscriptions').select('notify_inactivity,notify_recap,notify_year_recap').eq('endpoint', sub.endpoint).maybeSingle()
  return data ? { inactivity: data.notify_inactivity, recap: data.notify_recap, yearRecap: data.notify_year_recap } : null
}
