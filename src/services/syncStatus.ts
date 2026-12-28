export type SyncStatus = 'cloud-account' | 'cloud-guest' | 'local-fallback' | 'sync-error'
type Mode = Exclude<SyncStatus, 'sync-error'>
let mode: Mode = 'local-fallback'
const failures = new Set<string>()
const listeners = new Set<() => void>()
function notify() { listeners.forEach(fn => fn()) }

export function subscribeSync(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
export function syncStatus(): SyncStatus {
  if (mode === 'local-fallback' || globalThis.navigator?.onLine === false) return 'local-fallback'
  return failures.size ? 'sync-error' : mode
}
export function beginSync(next: Mode) {
  mode = next
  failures.clear()
  notify()
}
export function syncOk(operation: string) {
  if (failures.delete(operation)) notify()
}
export function syncFailed(operation: string, error: unknown) {
  // Never log tokens, emails, request bodies, or server error messages.
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
  console.warn('[KOMOREBI]', operation, /^[A-Za-z0-9_-]{1,48}$/.test(code) ? code : 'unavailable')
  failures.add(operation)
  notify()
}
if (typeof window !== 'undefined') {
  window.addEventListener('offline', notify)
  window.addEventListener('online', notify)
}
