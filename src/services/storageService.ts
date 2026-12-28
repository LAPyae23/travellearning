import { beginSync, syncFailed, syncOk } from './syncStatus.ts'
import { getSupabaseClient, isAdminAccount } from './authService.ts'
import { adaptation, bktMastery, getTrainedModel } from '../ml/mlEngine.ts'

export const languages = {
  ja: '🇯🇵 日本語',
  en: '🇺🇸 English',
  ko: '🇰🇷 한국어',
  zh: '🇨🇳 中文',
  fr: '🇫🇷 Français',
  es: '🇪🇸 Español',
}
export type Lang = keyof typeof languages
export const ranks = [5, 4, 3, 2, 1]
export const skills = [
  'Vocab',
  'Speaking',
  'Reading',
  'Listening',
  'Kanji',
] as const
export type Skill = (typeof skills)[number]
export const DEMO_PROGRESS_VERSION = 1
export const isDemoAccount = (id: string) => /^demo_n[1-5]$/.test(id)
export const seeds: Record<string, number> = {
  new_student: 0,
  demo_n5: 0,
  demo_n4: 0,
  demo_n3: 0,
  demo_n2: 0,
  demo_n1: 0,
  examiner: 0,
}
export const adapt = (level: number, correct: boolean) =>
  Math.max(1, Math.min(5, level + (correct ? -1 : 1)))
export const passes = (score: number, total: number) =>
  total > 0 && score / total >= 0.8
export function profile(id: string, lang: Lang) {
  const level = Number(id.match(/^demo_n([1-5])$/)?.[1] || 5)
  const mastery = Object.fromEntries(
    skills.map((k) => [k, seeds[id] || 0]),
  ) as Record<Skill, number>
  const result = {
    id,
    lang,
    level,
    day: isDemoAccount(id) || id === 'examiner' ? 1 : 0,
    mastery,
    phase: phases[0] as Phase,
    reviewed: {} as Record<string, number>,
    streak: 0,
    lastDay: 0,
    interview: false,
    demoProgressVersion: isDemoAccount(id) ? DEMO_PROGRESS_VERSION : undefined,
    words: {} as Record<string, number>,
    glosses: {} as Record<string, string>,
    cards: {} as Record<string, 'Again' | 'I know it'>,
    peekTimes: [] as number[],
    logs: [] as {
      hint?: 'peek' // legacy lookup events
      hint_count?: number
      user_id: string
      lang: Lang
      skill: Skill
      correct: boolean
      response_time_ms: number
      retries: number
      timestamp: string
      rank?: number
      hmm_mastery_after?: number
      mlp_yhat?: number
      cluster?: string
    }[],
  }
  for (const skill of skills) result.mastery[skill] = bktMastery(result, skill) * 100
  return result
}
export type Profile = ReturnType<typeof profile>
// A persisted Supabase session can coexist with a local Demo or Examiner login.
let activeProfile: Profile | undefined
let onlineLogin = false
let cloudId: string | undefined
let profileReadable = false
let client = getSupabaseClient()
export function activateProfile(p: Profile, online: boolean, ownerId = p.id) {
  activeProfile = p
  client = getSupabaseClient()
  onlineLogin = online
  cloudId = online ? ownerId : undefined
  profileReadable = false
  beginSync(!online ? 'local-fallback' : isDemoAccount(p.id) ? 'cloud-guest' : 'cloud-account')
}
export function isActiveProfile(p: Profile) { return activeProfile === p }
export async function canExportAll(p: Profile) {
  return onlineLogin && !isDemoAccount(p.id) && isActiveProfile(p) && await isAdminAccount(p.id) && isActiveProfile(p)
}
export const key = (id: string) => 'komorebi:' + id
export const reviewKey = (lang: Lang, word: string) => `${lang}:${word}`
function migrateReviewMap<T>(source: Record<string, T> | undefined, lang: Lang) {
  const next: Record<string, T> = {}
  const entries = Object.entries(source ?? {})
  for (const [oldKey, value] of entries)
    if (/^[a-z]{2}:.+/i.test(oldKey)) next[oldKey] = value
  for (const [oldKey, value] of entries)
    if (!/^[a-z]{2}:.+/i.test(oldKey) && !(reviewKey(lang, oldKey) in next))
      next[reviewKey(lang, oldKey)] = value
  return next
}
export function normalizeReviews(p: Profile) {
  p.reviewed = migrateReviewMap(p.reviewed, p.lang)
  p.words = migrateReviewMap(p.words, p.lang)
  p.glosses = migrateReviewMap(p.glosses, p.lang)
  p.cards = migrateReviewMap(p.cards, p.lang)
  return p
}
export function save(p: Profile) {
  normalizeReviews(p)
  localStorage.setItem(key(p.id), JSON.stringify(p))
  void syncProfile(p)
}
export function restore(id: string, lang: Lang): Profile {
  const saved = JSON.parse(localStorage.getItem(key(id)) || 'null')
  if (isDemoAccount(id) && saved?.demoProgressVersion !== DEMO_PROGRESS_VERSION)
    return resetDemoProgress(id, lang)
  return normalizeReviews(Object.assign(profile(id, lang), saved))
}
export function resetDemoProgress(id: string, lang: Lang): Profile {
  if (!isDemoAccount(id)) throw new Error('Only demo accounts can be reset here')
  if (activeProfile?.id === id) {
    activeProfile = undefined
    onlineLogin = false
  }
  const fresh = profile(id, lang)
  localStorage.removeItem(key(id) + ':shift')
  localStorage.removeItem(key(id) + ':telemetry-sync')
  save(fresh)
  return fresh
}
export function record(
  p: Profile,
  skill: Skill,
  correct: boolean,
  ms: number,
  retries = 0,
  lang = p.lang,
  hintCount = 0,
) {
  const model = getTrainedModel()
  const skillIndex = skills.indexOf(skill)
  const prior = bktMastery(p, skill)
  const guess = model.hmm_bkt.p_guess[skillIndex]
  const slip = model.hmm_bkt.p_slip[skillIndex]
  const learn = model.hmm_bkt.p_learn[skillIndex]
  const known = prior * (correct ? 1 - slip : slip)
  const posterior = known / (known + (1 - prior) * (correct ? guess : 1 - guess))
  p.mastery[skill] = 100 * (posterior + learn * (1 - posterior))
  const now = new Date()
  const today =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  p.lastDay = today
  const adapted = adaptation(p)
  p.logs.push({
    user_id: p.id,
    lang,
    rank: p.level,
    skill,
    correct,
    response_time_ms: Math.round(ms),
    retries,
    hint_count: hintCount,
    hmm_mastery_after: p.mastery[skill] / 100,
    mlp_yhat: adapted.y_hat,
    cluster: adapted.cluster,
    timestamp: now.toISOString(),
  })
  if (p.logs.length > 1000) p.logs.shift()
  save(p)
  void syncPendingTelemetry(p)
}

export const phases = [
  'MORNING_APARTMENT',
  'COMMUTE_TO_WORK',
  'KONBINI_SHIFT',
  'COMMUTE_HOME',
  'EVENING_APARTMENT',
  'SLEEP_REPORT',
] as const
export type Phase = (typeof phases)[number]
export function advanceDay(p: Profile) {
  if (p.phase === 'EVENING_APARTMENT') {
    p.day++
    p.streak++
  }
  p.phase = phases[(phases.indexOf(p.phase) + 1) % phases.length]
  save(p)
}
export function dailyModal(phase: Phase, prop: string) {
  if (phase === 'SLEEP_REPORT') return 'sleep'
  if (phase === 'EVENING_APARTMENT' && prop === 'TV') return 'tv'
  return prop ? 'review' : null
}

export const labMode = (lang: Lang) => (lang === 'ja' ? 'kanji' : 'flashcards')
export function masteryOf(p: Profile, word: string): number {
  return p.words?.[reviewKey(p.lang, word)] ?? p.words?.[word] ?? p.mastery.Kanji / 100
}
export function showRuby(p: Profile, word: string, enabled = true) {
  return enabled && p.level >= 4 && masteryOf(p, word) < 0.7
}
// Keep lookups separate from graded answers, including when there is no next answer.
export function recordPeek(p: Profile) {
  p.peekTimes ??= []
  p.peekTimes.push(Date.now())
  if (p.peekTimes.length > 1000) p.peekTimes.shift()
  save(p)
}
export function gradeWord(
  p: Profile,
  word: string,
  meaning: string,
  grade: 'Again' | 'I know it' | 'peek',
) {
  if (grade === 'peek') return recordPeek(p)
  const prior = masteryOf(p, word)
  const known = grade === 'I know it'
  p.words ??= {}
  p.glosses ??= {}
  const id = reviewKey(p.lang, word)
  p.words[id] = known
    ? Math.min(1, Math.max(0.7, prior + 0.1))
    : Math.max(0, prior - 0.05)
  p.cards[id] = known ? grade : 'Again'
  p.glosses[id] = meaning
  save(p)
}
async function currentCloudUser(p: Profile) {
  if (!isActiveProfile(p) || !onlineLogin) return null
  if (!client || navigator.onLine === false) throw Error('Offline')
  const { data, error } = await client.auth.getSession()
  if (error) throw error
  const user = data.session?.user
  if (!user || user.id !== cloudId || !isActiveProfile(p)) throw Error('Session changed')
  return user
}
function localTelemetry(p: Profile, owner = p.id) {
  return (p.logs ?? []).filter(row => row.hint !== 'peek').map(row => ({
    user_id: owner, lang: row.lang, rank: row.rank ?? p.level, skill: row.skill,
    correct: row.correct, response_time_ms: row.response_time_ms, retries: row.retries,
    hmm_mastery_after: row.hmm_mastery_after ?? p.mastery[row.skill] / 100,
    mlp_yhat: row.mlp_yhat ?? null, cluster: row.cluster ?? null, timestamp: row.timestamp,
  }))
}
async function syncProfile(p: Profile) {
  try {
    if (!profileReadable) return
    const user = await currentCloudUser(p)
    if (!user) return
    const adapted = adaptation(p)
    const { error } = await client!.from('profiles').upsert({
      user_id: user.id, email: user.email, lang: p.lang, rank: p.level, day: p.day,
      streak: p.streak, mastery: p.mastery, cluster: adapted.cluster,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    if (error) throw error
    syncOk('profile upsert')
  } catch (error) { syncFailed('profile upsert', error) }
}
const telemetryQueues = new Map<string, Promise<void>>()
async function syncPendingTelemetry(p: Profile) {
  const previous = telemetryQueues.get(p.id) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(async () => {
    try {
      if (!isActiveProfile(p) || !onlineLogin) return
      const user = await currentCloudUser(p)
      if (!user) return
      const marker = localStorage.getItem(key(p.id) + ':telemetry-sync') ?? ''
      const pending = p.logs.filter(row => row.hint !== 'peek' && row.timestamp > marker)
      if (!pending.length) return
      const { error } = await client!.from('telemetry').insert(localTelemetry({ ...p, logs: pending }, user.id))
      if (error) throw error
      syncOk('telemetry insert')
      localStorage.setItem(key(p.id) + ':telemetry-sync', pending.at(-1)!.timestamp)
    } catch (error) { syncFailed('telemetry insert', error) }
  })
  telemetryQueues.set(p.id, next)
  await next
}
export async function loadCloudProfile(p: Profile): Promise<Profile> {
  try {
    const user = await currentCloudUser(p)
    if (!user) return p
    const { data, error } = await client!.from('profiles').select('lang,rank,day,streak,mastery,cluster').eq('user_id', user.id).maybeSingle()
    if (error) throw error
    if (!isActiveProfile(p)) return p
    profileReadable = true
    syncOk('profile select')
    // Demo slots are local-first: do not resurrect pre-reset rank or day.
    if (!data || isDemoAccount(p.id)) return p
    p.level = Math.min(p.level, Number(data.rank) || p.level)
    p.day = Math.max(p.day, Number(data.day) || 0)
    p.streak = Math.max(p.streak, Number(data.streak) || 0)
    if (data.lang in languages) p.lang = data.lang as Lang
    if (data.mastery && typeof data.mastery === 'object')
      for (const skill of skills) p.mastery[skill] = Math.max(p.mastery[skill], Number(data.mastery[skill]) || 0)
    normalizeReviews(p)
  } catch (error) {
    // Don't overwrite an unread profile with local defaults.
    profileReadable = false
    syncFailed('profile select', error)
  } finally { void syncPendingTelemetry(p) }
  return p
}
export const TELEMETRY_COLUMNS = ['user_id','lang','rank','skill','correct','response_time_ms','retries','hmm_mastery_after','mlp_yhat','cluster','timestamp'] as const
export function csv(rows: Record<string, unknown>[]) {
  const quote = (v: unknown) => {
    const value = v === null || v === undefined ? '' : String(v)
    return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
  }
  return [TELEMETRY_COLUMNS.join(','), ...rows.map(row => TELEMETRY_COLUMNS.map(col => quote(row[col])).join(','))].join('\r\n')
}
export async function exportTelemetryCsv(p: Profile) {
  if (!isActiveProfile(p)) throw Error('Account changed. Reopen the terminal.')
  const userId = cloudId ?? p.id
  let rows: Record<string, unknown>[] = localTelemetry(p, userId) as Record<string, unknown>[]
  try {
    const user = await currentCloudUser(p)
    if (onlineLogin && user?.id === userId) {
      const { data, error } = await client!.from('telemetry').select(TELEMETRY_COLUMNS.join(',')).eq('user_id', userId).order('timestamp')
      if (error) throw error
      syncOk('telemetry select')
      if (data) rows = [...data as unknown as Record<string, unknown>[], ...rows]
    }
  } catch (error) { syncFailed('telemetry select', error) }
  if (!isActiveProfile(p)) throw Error('Account changed. Reopen the terminal.')
  const unique = new Map(rows.map(row => [`${row.user_id}:${row.timestamp}:${row.skill}:${row.retries}`, row]))
  return csv([...unique.values()])
}
export async function exportAllTelemetryCsv(p: Profile) {
  if (!client || !(await canExportAll(p))) throw Error('Verified online administrator required.')
  const { data, error } = await client.from('telemetry').select(TELEMETRY_COLUMNS.join(',')).order('timestamp')
  if (error || !data || !isActiveProfile(p)) {
    if (error) syncFailed('admin telemetry select', error)
    throw Error('Unable to export telemetry.')
  }
  syncOk('admin telemetry select')
  return csv(data as unknown as Record<string, unknown>[])
}
