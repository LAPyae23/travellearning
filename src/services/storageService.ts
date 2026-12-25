import { getSupabaseClient } from './authService.ts'
import { adaptation } from '../ml/mlEngine.ts'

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
export const seeds: Record<string, number> = {
  new_student: 0,
  demo_n5: 28,
  demo_n4: 52,
  demo_n3: 68,
  demo_n2: 79,
  demo_n1: 89,
  examiner: 28,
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
  return {
    id,
    lang,
    level,
    day: seeds[id] ? 6 - level : 0,
    mastery,
    phase: phases[0] as Phase,
    reviewed: {} as Record<string, number>,
    streak: 0,
    lastDay: 0,
    interview: false,
    words: {} as Record<string, number>,
    glosses: {} as Record<string, string>,
    cards: {} as Record<string, 'Again' | 'I know it'>,
    logs: [] as {
      hint?: 'peek'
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
}
export type Profile = ReturnType<typeof profile>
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
  return normalizeReviews(Object.assign(
    profile(id, lang),
    JSON.parse(localStorage.getItem(key(id)) || 'null'),
  ))
}
export function record(
  p: Profile,
  skill: Skill,
  correct: boolean,
  ms: number,
  retries = 0,
  lang = p.lang,
) {
  const prior = p.mastery[skill] / 100
  // Bayesian knowledge tracing with slip .1, guess .2 and learning .08
  const known = prior * (correct ? 0.9 : 0.1)
  const posterior = known / (known + (1 - prior) * (correct ? 0.2 : 0.8))
  p.mastery[skill] = 100 * (posterior + 0.08 * (1 - posterior))
  if (p.id === 'demo_n2' && p.level === 2 && correct) p.interview = true
  const now = new Date()
  const today =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  p.lastDay = today
  const model = adaptation(p)
  p.logs.push({
    user_id: p.id,
    lang,
    rank: p.level,
    skill,
    correct,
    response_time_ms: Math.round(ms),
    retries,
    hmm_mastery_after: p.mastery[skill] / 100,
    mlp_yhat: model.y_hat,
    cluster: model.cluster,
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
  return enabled && p.id !== 'demo_n1' && masteryOf(p, word) < 0.7
}
export function gradeWord(
  p: Profile,
  word: string,
  meaning: string,
  grade: 'Again' | 'I know it' | 'peek',
) {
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
  if (grade === 'peek') {
    p.logs.push({
      user_id: p.id,
      lang: p.lang,
      skill: 'Kanji',
      hint: 'peek',
      correct: false,
      retries: 0,
      response_time_ms: 0,
      timestamp: new Date().toISOString(),
    })
    if (p.logs.length > 1000) p.logs.shift()
  }
  save(p)
  if (grade === 'peek') void syncPendingTelemetry(p)
}
const client = getSupabaseClient()
async function currentCloudUser() {
  if (!client || typeof navigator === 'undefined' || !navigator.onLine) return null
  const { data } = await client.auth.getSession()
  return data.session?.user ?? null
}
function localTelemetry(p: Profile) {
  return (p.logs ?? []).map(row => ({
    user_id: p.id, lang: row.lang, rank: row.rank ?? p.level, skill: row.skill,
    correct: row.correct, response_time_ms: row.response_time_ms, retries: row.retries,
    hmm_mastery_after: row.hmm_mastery_after ?? p.mastery[row.skill] / 100,
    mlp_yhat: row.mlp_yhat ?? null, cluster: row.cluster ?? null, timestamp: row.timestamp,
  }))
}
async function syncProfile(p: Profile) {
  try {
    const user = await currentCloudUser()
    if (!user || user.id !== p.id) return
    const adapted = adaptation(p)
    await client!.from('profiles').upsert({
      user_id: p.id, email: user.email, lang: p.lang, rank: p.level, day: p.day,
      streak: p.streak, mastery: p.mastery, cluster: adapted.cluster,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
  } catch { /* Keep local progress available while offline. */ }
}
const telemetryQueues = new Map<string, Promise<void>>()
async function syncPendingTelemetry(p: Profile) {
  const previous = telemetryQueues.get(p.id) ?? Promise.resolve()
  const next = previous.catch(() => {}).then(async () => {
    try {
      const user = await currentCloudUser()
      if (!user || user.id !== p.id) return
      const marker = localStorage.getItem(key(p.id) + ':telemetry-sync') ?? ''
      const pending = p.logs.filter(row => row.timestamp > marker)
      if (!pending.length) return
      const { error } = await client!.from('telemetry').insert(localTelemetry({ ...p, logs: pending }))
      if (!error) localStorage.setItem(key(p.id) + ':telemetry-sync', pending.at(-1)!.timestamp)
    } catch { /* Keep the queued rows in the local profile. */ }
  })
  telemetryQueues.set(p.id, next)
  await next
}
export async function loadCloudProfile(p: Profile): Promise<Profile> {
  try {
    const user = await currentCloudUser()
    if (!user || user.id !== p.id) return p
    const { data, error } = await client!.from('profiles').select('lang,rank,day,streak,mastery,cluster').eq('user_id', p.id).maybeSingle()
    if (error || !data) { await syncProfile(p); return p }
    p.level = Math.min(p.level, Number(data.rank) || p.level)
    p.day = Math.max(p.day, Number(data.day) || 0)
    p.streak = Math.max(p.streak, Number(data.streak) || 0)
    if (data.lang in languages) p.lang = data.lang as Lang
    if (data.mastery && typeof data.mastery === 'object')
      for (const skill of skills) p.mastery[skill] = Math.max(p.mastery[skill], Number(data.mastery[skill]) || 0)
    normalizeReviews(p)
    save(p)
    void syncPendingTelemetry(p)
  } catch { /* Offline login continues with its local profile. */ }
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
export async function exportTelemetryCsv(userId: string) {
  let rows: Record<string, unknown>[] = localTelemetry(restore(userId, 'ja')) as Record<string, unknown>[]
  try {
    const user = await currentCloudUser()
    if (user?.id === userId) {
      const { data } = await client!.from('telemetry').select(TELEMETRY_COLUMNS.join(',')).eq('user_id', userId).order('timestamp')
      if (data) rows = [...data as unknown as Record<string, unknown>[], ...rows]
    }
  } catch { /* Export the local copy. */ }
  const unique = new Map(rows.map(row => [`${row.user_id}:${row.timestamp}:${row.skill}:${row.retries}`, row]))
  return csv([...unique.values()])
}
export async function exportAllTelemetryCsv() {
  let rows: Record<string, unknown>[] = []
  try {
    const user = await currentCloudUser()
    if (user) {
      const { data } = await client!.from('telemetry').select(TELEMETRY_COLUMNS.join(',')).order('timestamp')
      if (data) rows = data as unknown as Record<string, unknown>[]
    }
  } catch { /* Merge the offline profiles below. */ }
  if (!rows.length) {
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i)
      if (!storageKey?.startsWith('komorebi:') || storageKey.endsWith(':shift')) continue
      try {
        const p = JSON.parse(localStorage.getItem(storageKey) || 'null') as Profile | null
        if (p?.id && Array.isArray(p.logs)) rows.push(...localTelemetry(p))
      } catch { /* Skip malformed local profiles. */ }
    }
  }
  return csv(rows)
}

