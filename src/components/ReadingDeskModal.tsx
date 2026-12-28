import { useState } from 'react'
import {
  gradeWord,
  labMode,
  masteryOf,
  reviewKey,
  record,
  type Profile,
} from '../services/storageService'
import { FuriganaText } from './FuriganaText'
import { KanjiLabTab, type Card } from './KanjiLabTab'
import type { DailyPack } from './DailyHud'

export type Passage = Card & {
  level?: number
  keyword?: string
  keySentence?: string
  question?: string
  choices?: string[]
  answer?: string
  my?: string
  words?: Card[]
  passageRuby?: string
  source?: string
}

type DeskProps = {
  p: Profile
  pack?: DailyPack
  enabled: boolean
  close: () => void
}

export function ReadingDeskModal(props: DeskProps) {
  const {p, pack} = props
  const passages = (pack?.readings ?? []).filter((c) => c.question)
  const matches = passages.filter((c) => c.level === p.level)
  const pool = matches.length ? matches : passages
  const entry = pool[p.day % pool.length] ?? pack?.readings?.[0]
  // Remount the attempt (including the timer and hints) on a passage change.
  return <ReadingAttempt key={entry?.text} {...props} entry={entry} />
}

function ReadingAttempt({p, pack, enabled, close, entry}: DeskProps & {entry?: Passage}) {
  const [vocabularyUsed, setVocabularyUsed] = useState(false)
  const [lab, switchTab] = useState(false),
    [step, hint] = useState(0),
    [answer, choose] = useState(''),
    [words, review] = useState<Card[]>([])
  const [start] = useState(Date.now)
  const japanese = labMode(p.lang) === 'kanji'
  function render(text: string) {
    return japanese ? <FuriganaText {...{ text, p }} enabled={enabled && p.level >= 4} /> : text
  }
  function passageContent(item: Passage) {
    // Match hints against plain text, keeping each annotated word intact.
    const text = item.text
    const key = step >= 2 && item.keySentence
    const startKey = key ? text.indexOf(key) : -1
    const endKey = key ? startKey + key.length : -1
    const keyword = step > 0 && item.keyword
    const ranges: [number, number][] = []
    if (keyword) {
      for (let i = text.indexOf(keyword); i >= 0; i = text.indexOf(keyword, i + keyword.length))
        ranges.push([i, i + keyword.length])
    }
    const parts = japanese && p.level >= 4 && item.passageRuby
      ? item.passageRuby.replace(/<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>/g, '$1[$2]').split(/([一-龯々]+\[[^\]]+\])/u)
      : [text]
    const boundaries = [startKey, endKey, ...ranges.flat()].sort((a,b) => a-b)
    let offset = 0
    return parts.flatMap((part, i) => {
      const from = offset
      offset += i % 2 ? part.indexOf('[') : part.length
      const cuts = i % 2 ? [] : boundaries.filter(n => n > from && n < offset)
      let pos = from
      return [...cuts, offset].map(end => {
        const begin = pos
        pos = end
        if (begin === end) return null
        const content = render(i % 2 ? part : part.slice(begin-from, end-from))
        const marked = ranges.some(([a,b]) => begin < b && end > a)
        return <span key={begin} className={startKey >= 0 && begin < endKey && end > startKey ? 'bg-teal-700' : undefined}>
          {marked ? <mark>{content}</mark> : content}
        </span>
      })
    })
  }
  const correct = entry?.answer ?? entry?.meaning
  return (
    <>
      <style>
        {
          '.daily button[aria-pressed=true]{background:#fcd68a;color:#173939}.daily button:disabled{opacity:.65}'
        }
      </style>
      <small>STUDY DESK · DAY {p.day}</small>
      <div>
        <button autoFocus aria-pressed={!lab} onClick={() => switchTab(false)}>
          Daily reading
        </button>
        <button aria-pressed={lab} onClick={() => switchTab(true)}>
          {japanese ? 'Kanji Mini-Lab' : 'Flashcards'}
        </button>
      </div>
      {lab ? (
        <KanjiLabTab p={p} cards={pack?.kanjiLab ?? []} />
      ) : entry ? (
        <div>
          <h2>{entry.level ? 'JLPT N' + entry.level : 'Daily word'}</h2>
          <div className="rounded-xl bg-white/10 p-4 text-xl leading-loose">
            {passageContent(entry)}
          </div>
          {japanese && !!entry.words?.length && (
            <details onToggle={e => { if (e.currentTarget.open) setVocabularyUsed(true) }}>
              <summary>Vocabulary hints</summary>
              {entry.words.map((w) => <div key={w.text}>{w.text} · {w.meaning}</div>)}
            </details>
          )}
          <small>{entry.source && <>Source: {entry.source} · </>}
            <a className="underline" href="/languages/NOTICE-readings.txt" target="_blank" rel="noopener noreferrer">Sources &amp; Licenses</a>
          </small>
          {entry.keyword && step < 3 && (
            <button onClick={() => hint(step + 1)}>
              Hint {step + 1}/3 ·{' '}
              {['Linking word', 'Key sentence', 'Breakdown'][step]}
            </button>
          )}
          {step === 3 && (
            <p>
              {entry.meaning}
              <br />
              {entry.my}
            </p>
          )}
          <p>{render(entry.question ?? 'What does this mean?')}</p>
          {(entry.choices ?? pack?.readings?.map((c) => c.meaning).sort())?.map(
            (c) => (
              <button
                disabled={!!answer}
                key={c}
                onClick={() => {
                  choose(c)
                  review(
                    (entry.words ?? [entry]).filter(
                      (w) =>
                        entry.text.includes(w.text) &&
                        (masteryOf(p, w.text) < 0.7 ||
                          p.cards[reviewKey(p.lang, w.text)] === 'Again'),
                    ),
                  )
                  record(p, 'Reading', c === correct, Date.now() - start, 0, p.lang, step + Number(vocabularyUsed))
                }}
              >
                {c}
              </button>
            ),
          )}
          {answer && (
            <>
              <p>{answer === correct ? '✓ Correct' : 'Answer · ' + correct}</p>
              {words.map((w) => (
                <div className="border-t border-white/20 py-2" key={w.text}>
                  {render(w.text)} · {w.meaning}
                  <br />
                  {(['Again', 'I know it'] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => {
                        gradeWord(p, w.text, w.meaning, g)
                        review(words.filter((x) => x !== w))
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>
      ) : (
        <p>No passage available</p>
      )}
      <button onClick={close}>Close</button>
    </>
  )
}
