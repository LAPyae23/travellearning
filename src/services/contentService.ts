import { syncFailed, syncOk, syncStatus } from './syncStatus.ts'
import { getSupabaseClient } from './authService.ts'
import type { Lang } from './storageService.ts'
import { localCheckoutDialogues, type WorkplaceDialogue } from '../game/shift.ts'
import { localCareerDialogues } from '../game/career.ts'

export type LearningItem = {
  text: string
  reading: string
  meaning: string
  meaning_mm: string
  level: number
  parts: string[]
  sign: boolean
}

type Row = Record<string, unknown>
const rankNumber = (value: unknown) => {
  if (typeof value === 'number') return value
  const match = String(value ?? '').match(/[1-5]/)
  return match ? Number(match[0]) : undefined
}
const stringField = (row: Row, ...keys: string[]) => {
  for (const key of keys) if (typeof row[key] === 'string' && row[key]) return row[key] as string
  return ''
}

function normalizeLearningItem(row: Row, level: number): LearningItem | null {
  const text = stringField(row, 'text', 'term', 'word', 'kanji', 'japanese')
  const meaning = stringField(row, 'meaning', 'meaning_en', 'english', 'translation')
  if (!text || !meaning) return null
  const suppliedParts = Array.isArray(row.parts) ? row.parts.filter((part): part is string => typeof part === 'string') : []
  return {
    text,
    reading: stringField(row, 'reading', 'furigana', 'kana'),
    meaning,
    meaning_mm: stringField(row, 'meaning_mm', 'burmese', 'my'),
    level: rankNumber(row.level) ?? level,
    parts: suppliedParts.length > 1 ? suppliedParts : Array.from(text),
    sign: typeof row.sign === 'boolean' ? row.sign : true,
  }
}

async function queryRows(table: string, language: Lang, level: number): Promise<Row[]> {
  const client = getSupabaseClient()
  if (!client || syncStatus() === 'local-fallback') return []
  const operation = table + ' select'
  try {
    const select = () => client.from(table).select('*').eq('language', language)
    if (table === 'workplace_dialogues') {
      const { data, error } = await select().in('level', [String(level), `N${level}`]).order('id')
      if (error) throw error
      syncOk(operation)
      return data ?? []
    }
    for (const rank of [level, `N${level}`]) {
      const { data, error } = await select().eq('level', rank)
      if (error) throw error
      if (data?.length) {
        syncOk(operation)
        return data
      }
    }
    syncOk(operation)
  } catch (error) { syncFailed(operation, error) }
  return []
}

export async function loadLearningItems(
  language: Lang = 'ja',
  level = 5,
  localItems: unknown[] = [],
): Promise<LearningItem[]> {
  const remote = (await queryRows('learning_items', language, level))
    .map(row => normalizeLearningItem(row, level))
    .filter((item): item is LearningItem => !!item)
  if (remote.length) return remote

  const localRows = localItems.filter((item): item is Row => !!item && typeof item === 'object')
  const ranked = localRows.filter(row => rankNumber(row.level) === level)
  const source = ranked.length ? ranked : localRows
  return source.map(row => normalizeLearningItem(row, level)).filter((item): item is LearningItem => !!item)
}

export function normalizeDialogue(row: Row, level: number): WorkplaceDialogue | null {
  const question = stringField(row, 'npc_text', 'question', 'prompt')
  const choices = row.choices
  const index = row.correct_index
  if (choices !== undefined && (!Array.isArray(choices) || !choices.every(c => typeof c === 'string' && c.trim())
    || typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= choices.length)) return null
  const answer = Array.isArray(choices) ? choices[Number(index)] : stringField(row, 'answer', 'correct', 'correct_answer', 'reply')
  const alternatives = Array.isArray(choices) ? choices.filter(c => c !== answer) : undefined
  const distractor = alternatives ? alternatives[0] : stringField(row, 'distractor', 'wrong', 'wrong_answer')
  if (!question || !answer || !distractor) return null
  const tag = stringField(row, 'station', 'kind', 'type', 'category').toLowerCase()
  const kind: WorkplaceDialogue['kind'] = tag.includes('interview') ? 'interview' : tag.includes('office') ? 'office' : tag.includes('career')||tag.includes('manager') ? 'career' : 'checkout'
  return {
    kind, alternatives,
    level: rankNumber(row.level) ?? level,
    title: stringField(row, 'title', 'label') || 'Workplace Dialogue',
    question,
    answer,
    distractor,
    en: stringField(row, 'en', 'meaning_en', 'english'),
    my: stringField(row, 'hint_mm', 'my', 'meaning_mm', 'burmese'),
  }
}

export async function loadWorkplaceDialogues(language: Lang = 'ja', level = 5): Promise<WorkplaceDialogue[]> {
  const local: WorkplaceDialogue[] = [
    ...localCheckoutDialogues(level),
    ...localCareerDialogues(level),
  ]
  const remote = (await queryRows('workplace_dialogues', language, level))
    .map(row => normalizeDialogue(row, level))
    .filter((row): row is WorkplaceDialogue => !!row)
  if (!remote.length) return local

  const suppliedKinds = new Set(remote.map(row => row.kind))
  return [...remote, ...local.filter(row => !suppliedKinds.has(row.kind))]
}

