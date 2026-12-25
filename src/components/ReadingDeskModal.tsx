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
}

export function ReadingDeskModal({
  p,
  pack,
  enabled,
  close,
}: {
  p: Profile
  pack?: DailyPack
  enabled: boolean
  close: () => void
}) {
  const [lab, switchTab] = useState(false),
    [step, hint] = useState(0),
    [answer, choose] = useState(''),
    [words, review] = useState<Card[]>([])
  const [start] = useState(Date.now)
  const japanese = labMode(p.lang) === 'kanji'
  const passages = (pack?.readings ?? []).filter((c) => c.question)
  const matches = passages.filter((c) => c.level === p.level)
  const pool = matches.length ? matches : passages
  const entry = pool[p.day % pool.length] ?? pack?.readings?.[0]
  function render(text: string) {
    return japanese ? <FuriganaText {...{ text, p, enabled }} /> : text
  }
  function highlight(text: string) {
    const keyword = entry?.keyword
    if (!step || !keyword) return render(text)
    return text.split(keyword).map((part, i) => (
      <span key={i}>
        {i > 0 && <mark>{render(keyword)}</mark>}
        {render(part)}
      </span>
    ))
  }
  const key = entry?.keySentence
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
        <button aria-pressed={!lab} onClick={() => switchTab(false)}>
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
            {step >= 2 && key
              ? entry.text.split(key).map((part, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span className="bg-teal-700">{highlight(key)}</span>
                    )}
                    {highlight(part)}
                  </span>
                ))
              : highlight(entry.text)}
          </div>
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
                  record(p, 'Reading', c === correct, Date.now() - start, step)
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
