import { useRef, useState, type PointerEvent } from 'react'
import { record, gradeWord, labMode, type Profile } from '../services/storageService'
import { speak } from '../services/speechService'
import { FuriganaText } from './FuriganaText'

export type Card = {
  text: string
  meaning: string
  meaning_mm?: string
  level?: number
  reading?: string
  parts?: string[]
  sign?: boolean
}

function Scratchpad() {
  const canvas = useRef<HTMLCanvasElement>(null)
  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const el = e.currentTarget,
      ctx = el.getContext('2d')!
    const rect = el.getBoundingClientRect()
    const x = ((e.clientX - rect.left) * el.width) / rect.width,
      y = ((e.clientY - rect.top) * el.height) / rect.height
    if (e.type === 'pointerdown') {
      el.setPointerCapture(e.pointerId)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
    } else if (el.hasPointerCapture(e.pointerId)) {
      ctx.lineTo(x, y)
      ctx.stroke()
    }
  }
  return (
    <details className="mt-4">
      <summary className="cursor-pointer">Stroke scratchpad</summary>
      <canvas
        ref={canvas}
        width={600}
        height={340}
        className="mt-2 w-full touch-none rounded-lg bg-amber-50"
        onPointerDown={draw}
        onPointerMove={draw}
      />
      <button
        onClick={() =>
          canvas.current?.getContext('2d')?.clearRect(0, 0, 600, 340)
        }
      >
        Clear
      </button>
    </details>
  )
}

export function KanjiLabTab({ p, cards }: { p: Profile; cards: Card[] }) {
  const [mode, setMode] = useState(0),
    [index, next] = useState(0),
    [answer, pick] = useState(''),
    [parts, combine] = useState<string[]>([])
  const start = useRef(Date.now())
  function submit(value:string, correct:boolean) {
    if(answer)return
    pick(value)
    if(p.phase==='EVENING_APARTMENT')Object.assign(p,{labDay:p.day})
    gradeWord(p, card?.text ?? value, card?.meaning ?? value, correct ? 'I know it' : 'Again')
    record(p,japanese ? 'Kanji' : 'Vocab',correct,Date.now()-start.current)
  }
  const japanese = labMode(p.lang) === 'kanji'
  const deck = !japanese
    ? cards
    : cards.filter((c) =>
        mode === 0 ? c.reading : mode === 1 ? (c.parts?.length ?? 0) > 1 : c.sign !== false,
      )
  const card = deck[index % deck.length]
  function reset(m: number, i: number) {
    start.current=Date.now()
    setMode(m)
    next(i)
    pick('')
    combine([])
  }
  if (!japanese)
    return card ? (
      <div className="text-center">
        <h2>{card.text}</h2>
        <button onClick={() => speak(card.text, p.lang)}>▶ Listen</button>
        {answer ? (
          <>
            <p>{answer}</p>
            <button onClick={() => reset(0, index + 1)}>Next →</button>
          </>
        ) : (
          <>{[...new Set([card.meaning,...cards.map(c=>c.meaning)])].slice(0,4).sort().map(c=>
            <button key={c} onClick={()=>submit(c===card.meaning?'✓ '+c:'Try again · '+card.meaning,c===card.meaning)}>{c}</button>)}</>
        )}
      </div>
    ) : (
      <p>No cards available</p>
    )
  const solution =
    mode === 0 ? card?.reading : mode === 1 ? card?.text : card?.meaning
  const choices =
    mode === 1
      ? [...new Set(cards.flatMap((c) => c.parts ?? [c.text[0]]))]
      : [
          ...new Set(deck.map((c) => (mode === 0 ? c.reading! : c.meaning))),
        ].sort()
  return (
    <>
      {['読み方 Match', 'Radical Puzzle', 'Konbini Sign Hunt'].map(
        (name, i) => (
          <button
            key={name}
            aria-pressed={mode === i}
            onClick={() => reset(i, 0)}
          >
            {name}
          </button>
        ),
      )}
      {card ? (
        <>
          <h2>
            {mode === 1 ? (
              parts.join(' + ') || '□ + □'
            ) : (
              <FuriganaText p={p} text={card.text} enabled={false} />
            )}
          </h2>
          {mode === 1 && <p>Build “{card.meaning}” from left to right.</p>}
          {card.meaning_mm && <small className="block">{card.meaning_mm}</small>}
          {choices.map((c) => (
            <button
              key={c}
              disabled={!!answer}
              onClick={() => {
                if (mode !== 1) {
                  submit(c,c===solution)
                  return
                }
                const pair = [...parts, c]
                combine(pair)
                if (pair.length === (card.parts?.length ?? 2))
                  submit(pair.join('') === card.parts!.join('') ? card.text : 'miss',
                    pair.join('') === card.parts!.join(''))
              }}
            >
              {c}
            </button>
          ))}
          {answer && (
            <p aria-live="polite">
              {answer === solution ? '✓ Correct' : 'Try again'} ·{' '}
              {mode === 1 ? card.parts?.join(' + ') + ' = ' : ''}
              {solution}
              <button
                onClick={() => reset(mode, index + Number(answer === solution))}
              >
                {answer === solution ? 'Next' : 'Retry'}
              </button>
            </p>
          )}
        </>
      ) : (
        <p>No cards available</p>
      )}
      <Scratchpad />
    </>
  )
}

