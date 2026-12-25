import { createClient } from '@supabase/supabase-js'
const env: Record<string,string> =
  (import.meta as ImportMeta & { env: Record<string, string> }).env ?? {}
const url = env.VITE_SUPABASE_URL,
  anon = env.VITE_SUPABASE_ANON_KEY
const client =
  url && anon
    ? createClient(url, anon, {
        auth: { persistSession: true, detectSessionInUrl: false },
      })
    : null
export function getSupabaseClient() { return client }
export async function isAdminAccount() {
  if (!client) return false
  try {
    const { data } = await client.auth.getUser()
    const user = data.user
    const allow = (env.VITE_ADMIN_EMAILS ?? '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean)
    return !!user && (user.app_metadata?.role === 'admin' || user.user_metadata?.role === 'admin' || allow.includes((user.email ?? '').toLowerCase()))
  } catch { return false }
}
export type Account = { id: string; email?: string; online?: boolean }
async function verifier(password: string, salt: string) {
  const enc = new TextEncoder()
  const material = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: enc.encode(salt),
      iterations: 600000,
    },
    material,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
const credential = (email: string) => 'student:' + email
export async function authenticate(
  email: string,
  password: string,
  register: boolean,
): Promise<Account> {
  email = email.trim().toLowerCase()
  const name = credential(email)
  const cached = JSON.parse(localStorage.getItem(name) || 'null')
  let id = 'local:' + email
  let online = false
  if (client && typeof navigator !== 'undefined' && navigator.onLine) {
    const { data, error } = register
      ? await client.auth.signUp({ email, password })
      : await client.auth.signInWithPassword({ email, password })
    if (error && error.status !== 0 && error.name !== 'AuthRetryableFetchError')
      throw error
    if (!error) {
      if (!data.session) throw Error('Confirm your email, then log in.')
      id = data.session.user.id
      online = true
    }
  }
  if (!online) {
    if (register && cached)
      throw Error('Account already exists on this device.')
    if (!register) {
      if (!cached || (await verifier(password, cached.salt)) !== cached.hash)
        throw Error('No matching offline login on this device.')
      return { id: cached.id, email }
    }
  }
  const salt = crypto.randomUUID()
  localStorage.setItem(
    name,
    JSON.stringify({ id, salt, hash: await verifier(password, salt) }),
  )
  return { id, email, online }
}
export async function logout(a: Account, remove = false, clear = () => {}) {
  if (remove) {
    if (a.email && !a.online && !a.id.startsWith('local:'))
      throw Error('Log in online to delete this account.')
    if (a.online && client) {
      const { error } = await client.rpc('delete_own_account')
      if (error) throw error
    }
    if (a.email) localStorage.removeItem(credential(a.email))
    clear()
  }
  if (client && a.online) await client.auth.signOut({ scope: 'local' })
  location.reload()
}
