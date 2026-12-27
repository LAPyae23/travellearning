import { useState } from 'react'
import { createPortal } from 'react-dom'
import { gradeWord, reviewKey, showRuby, type Profile } from '../services/storageService'
import { speak } from '../services/speechService'
import dictionary from './kanji.json'

const cards: Record<string, string[]> = dictionary.cards
const readings: Record<string, string> = dictionary.readings
const tokens = new RegExp(
  '([一-龯々]+\\[[^\\]]+\\]|' +
    Object.keys(readings)
      .sort((a, b) => b.length - a.length)
      .join('|') +
    '|[一-龯])',
  'gu',
)

export function FuriganaText({
  text,
  p,
  enabled = true,
}: {
  text: string
  p: Profile
  enabled?: boolean
}) {
  const [selected, select] = useState('')
  const [on, kun, meaning, mnemonic, examples] = cards[selected] ?? []
  function inspect(char: string, word: string) {
    gradeWord(p, char, cards[char]?.[2] || readings[word] || word, 'peek')
    select(char)
  }
  return (
    <>
      {text.split(tokens).map((part, i) => {
        if (i % 2 === 0) return part
        const [word, annotation] = part.split('[')
        const reading = annotation?.slice(0, -1) || readings[word]
        const base = Array.from(word).map((char, j) => (
          <span
            key={j}
            role="button"
            tabIndex={0}
            style={{ pointerEvents: 'auto', cursor: 'help' }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                e.stopPropagation()
                inspect(char, word)
              }
            }}
            onClick={(e) => {
              e.stopPropagation()
              inspect(char, word)
            }}
          >
            {char}
          </span>
        ))
        // Explicit beginner readings stay visible even for mastered words.
        const explicit = annotation && p.lang === 'ja' && p.level >= 4
        const visible = explicit ? enabled : showRuby(p, word, enabled) &&
          (word.length === 1 ||
            p.words?.[reviewKey(p.lang, word)] != null ||
            [...word].some((c) => showRuby(p, c)))
        return reading && visible ? (
          <ruby key={i}>
            {base}
            <rt>{reading}</rt>
          </ruby>
        ) : (
          <span key={i}>{base}</span>
        )
      })}
      {selected &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] grid place-items-center bg-black/40 pointer-events-auto"
            onClick={(e) => {
              e.stopPropagation()
              select('')
            }}
          >
            <section
              role="dialog"
              aria-label="Kanji radical"
              className="w-72 rounded-2xl bg-slate-900 p-5 text-white leading-7 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="float-right"
                autoFocus
                onClick={() => select('')}
              >
                Close
              </button>
              <strong className="text-4xl">{selected}</strong>{' '}
              <button onClick={() => speak(selected, 'ja')}>▶ Play</button>
              {meaning ? (
                <>
                  <p>
                    On {on} · Kun {kun}
                  </p>
                  <b>{meaning}</b>
                  <p>{mnemonic}</p>
                  <p>{examples}</p>
                </>
              ) : (
                <p>
                  <a
                    href={
                      'https://jisho.org/search/' + selected + '%20%23kanji'
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Look up readings and radicals ↗
                  </a>
                </p>
              )}
            </section>
          </div>,
          document.body,
        )}
    </>
  )
}

