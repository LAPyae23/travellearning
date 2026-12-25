import React, { useState, useRef } from 'react'
import {
  adapt,
  passes,
  ranks,
  record,
  type Profile,
} from '../services/storageService'
import { speak, listen } from '../services/speechService'
type Item = { text: string; meaning: string; reading?: string; meaning_mm?: string; level?: number; parts?: string[]; sign?: boolean }
type Bank = Record<string, Item[]>
export type Pack = {
  placementTest: Bank
  skipTests: Bank
  kanjiLab: Item[]
  signage: { open: string; closed: string }
  meta: { pack: string }
}
export function PlacementModal({
  p,
  pack,
  finish,
  cancel,
}: {
  p: Profile
  pack: Pack
  finish: (n: number) => void
  cancel: () => void
}) {
  const skip = p.day > 0
  const [level, set] = useState(skip ? p.level - 1 : 3)
  const [history, update] = useState<number[]>([])
  const [score, add] = useState(0)
  const [override, show] = useState(false)
  const [note, message] = useState('')
  const count = history.length,
    total = skip ? 5 : 6
  const items = (skip ? pack.skipTests : pack.placementTest)['N' + level]
  const visits = history.filter((n) => n === level).length
  const item = items[visits % items.length]
  const reverse = visits >= items.length
  const [offset] = useState(() => Math.floor(Math.random() * items.length))
  const started = useRef(Date.now())
  const stop = useRef<(() => void) | undefined>(undefined)
  React.useEffect(
    () => () => {
      stop.current?.()
      window.speechSynthesis?.cancel()
    },
    [count],
  )
  function answer(ok: boolean, spoken = false) {
    record(
      p,
      spoken ? 'Speaking' : reverse ? 'Reading' : 'Vocab',
      ok,
      Date.now() - started.current,
    )
    started.current = Date.now()
    if (!skip) set(adapt(level, ok))
    if (ok) add(score + 1)
    update([...history, level])
    message('')
  }
  const pass = !skip || passes(score, total)
  return (
    <section className="study">
      <b>
        {skip
          ? 'Skip to N' + level + ' · 80% required'
          : '採用テスト · Placement'}
      </b>
      <progress max={total} value={count} />
      {count === total ? (
        <>
          <h2>
            {score}/{total} · {pass ? 'N' + level : 'Keep practising'}
          </h2>
          {pass && <button onClick={() => finish(level)}>Continue →</button>}
          {!skip && (
            <button onClick={() => show(true)}>Try another level</button>
          )}
          {override &&
            ranks.map((n) => (
              <button key={n} onClick={() => set(n)}>
                N{n}
              </button>
            ))}
        </>
      ) : (
        <>
          <small>
            N{level} · {count + 1} / {total}
          </small>
          <h2>{reverse ? item.meaning : item.text}</h2>
          {!reverse && (
            <button
              onClick={() => {
                if (!speak(item.text, p.lang))
                  message('Read the prompt and select an answer.')
              }}
            >
              ▶ Listen
            </button>
          )}
          {reverse && (
            <button
              onClick={() => {
                stop.current?.()
                stop.current = listen(
                  p.lang,
                  (t) =>
                    answer(
                      t.trim().toLowerCase() === item.text.toLowerCase(),
                      true,
                    ),
                  () => message('Choose an answer below.'),
                )
              }}
            >
              🎙 Speak
            </button>
          )}
          <p>{note}</p>
          {items.map((_, i) => {
            const option = items[(i + offset + count * 2) % items.length]
            return (
              <button
                className="choice"
                key={i}
                onClick={() => answer(item === option)}
              >
                {reverse ? option.text : option.meaning}
              </button>
            )
          })}
        </>
      )}
      <button onClick={cancel}>{skip ? 'Back' : 'Log out'}</button>
    </section>
  )
}

