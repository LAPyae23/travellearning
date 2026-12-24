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
    }[],
  }
}
export type Profile = ReturnType<typeof profile>
export const key = (id: string) => 'komorebi:' + id
export function save(p: Profile) {
  localStorage.setItem(key(p.id), JSON.stringify(p))
}
export function restore(id: string, lang: Lang): Profile {
  return Object.assign(
    profile(id, lang),
    JSON.parse(localStorage.getItem(key(id)) || 'null'),
  )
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
  p.logs.push({
    user_id: p.id,
    lang,
    skill,
    correct,
    response_time_ms: Math.round(ms),
    retries,
    timestamp: now.toISOString(),
  })
  if (p.logs.length > 1000) p.logs.shift()
  save(p)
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
  return p.words?.[word] ?? p.mastery.Kanji / 100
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
  p.words[word] = known
    ? Math.min(1, Math.max(0.7, prior + 0.1))
    : Math.max(0, prior - 0.05)
  p.cards[word] = known ? grade : 'Again'
  p.glosses[word] = meaning
  if (grade === 'peek') {
    p.logs.push({
      user_id: p.id,
      lang: 'ja',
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
}
