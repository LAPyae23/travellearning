import { ReadingDeskModal, type Passage } from './ReadingDeskModal'
import type { Card } from './KanjiLabTab'
import { useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ApartmentScene, furniture } from '../game/ApartmentScene'
import type { Shift } from '../game/shift'
import {
  gradeWord,
  advanceDay,
  phases,
  record,
  dailyModal,
  type Profile,
  type Phase,
} from '../services/storageService'
import { TvListeningModal, entries, field } from './TvListeningModal'
import { SleepReportModal } from './SleepReportModal'
import { speak } from '../services/speechService'

export type DailyPack = {
  apartmentVocab?: unknown
  tvShows?: unknown
  kanjiLab?: Card[]
  readings?: Passage[]
}
const goals = [
  'Review gold markers, then use the front door',
  'Walk to Komorebi 24',
  'Open the store and serve customers',
  'Walk home to 203',
  'Study, watch TV or sleep in bed',
  'Review your progress',
]
const panel = 'rounded-xl bg-slate-950/90 text-white shadow-xl p-4'
export function Banner({
  p,
  jump,
}: {
  p: Profile
  jump: (phase: Phase) => void
}) {
  return (
    <div
      className={
        panel +
        ' absolute top-3 left-1/2 -translate-x-1/2 z-20 text-center text-sm'
      }
    >
      <b className="text-amber-300">
        Day {p.day} · {p.phase.split('_').join(' ')}
      </b>
      <div>{goals[phases.indexOf(p.phase)]}</div>
      {p.id === 'examiner' && (
        <label>
          Viva{' '}
          <select
            className="bg-slate-800"
            value={p.phase}
            onChange={(e) => jump(e.target.value as Phase)}
          >
            {phases.map((phase) => (
              <option key={phase}>{phase}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
export function DailyHud({
  p,
  s,
  pack,
  jump,
}: {
  p: Profile
  s: Shift
  pack?: DailyPack
  jump: (phase: Phase) => void
}) {
  const [near, focus] = useState(''),
    [prop, open] = useState('')
  const start = useRef(0)
  const street = p.phase.startsWith('COMMUTE')
  const late = p.phase === 'COMMUTE_HOME' || p.phase === 'EVENING_APARTMENT'
  const modal = dailyModal(p.phase, prop)
  const raw = entries(pack?.apartmentVocab)
  const items = (raw.length ? raw : entries(pack?.kanjiLab))
    .map((v, i) => {
      const text = field(
        v,
        'text',
        'word',
        'kanji',
        'term',
        'target',
        'vocab',
        'label',
        'name',
        'jp',
        'ja',
        'japanese',
        'phrase',
        'front',
        'value',
        'vocabulary',
      )
      const meaning = field(
        v,
        'meaning',
        'translation',
        'english',
        'gloss',
        'en',
        'reading',
        'back',
        'definition',
      )
      const hint = field(
        v,
        'prop',
        'object',
        'id',
        'key',
        'item',
        'name',
      ).toLowerCase()
      const index = furniture.findIndex(([name]) =>
        hint.includes(name.split(' ').pop()!.toLowerCase()),
      )
      return {
        text,
        meaning,
        name: furniture[index >= 0 && index < 6 ? index : i % 6][0],
      }
    })
    .filter((v) => v.text)
  const today = Array.from(
    { length: Math.min(3, items.length) },
    (_, i) => items[(p.day * 3 + i) % items.length],
  )
  const extras = Object.keys(p.glosses ?? {})
    .filter(text => !items.some(v => v.text === text))
    .map(text => ({text, meaning: p.glosses[text], name: 'Study Desk' as const}))
  const due = [...extras, ...items].filter(
    (v) => p.cards[v.text] === 'Again' && p.reviewed?.[v.text] !== p.day,
  )
  const marked = [
    ...due,
    ...today.filter((v) => p.reviewed?.[v.text] !== p.day),
  ]
  const item =
    late && prop === 'Study Desk'
      ? (marked[0] ?? today[0])
      : ([...marked, ...items].find((v) => v.name === prop) ??
        items[furniture.findIndex(([name]) => name === prop) % items.length])
  function next() {
    document.exitPointerLock?.()
    if (p.phase === 'EVENING_APARTMENT') {
      jump('SLEEP_REPORT')
      return
    }
    advanceDay(p)
    s.day = p.day
    s.save()
    s.render()
  }
  function interact(name: string) {
    if (street) {
      next()
      return
    }
    if (name === 'Front Door') {
      if (!late) next()
      return
    }
    if (late && name === 'Bed') {
      next()
      return
    }
    document.exitPointerLock?.()
    start.current = Date.now()
    open(name)
  }
  function close() {
    open('')
  }
  return (
    <>
      {modal !== 'sleep' && (
        <Canvas camera={{ fov: 74, near: 0.04, far: 80 }}>
          <ApartmentScene
            {...{ s, street, late, focus }}
            marks={late ? [] : marked.map((v) => v.name)}
            paused={!!modal}
            useProp={interact}
          />
        </Canvas>
      )}
      <Banner p={p} jump={jump} />
      {!modal && (
        <div
          className={
            panel +
            ' absolute bottom-5 left-1/2 -translate-x-1/2 text-center text-sm'
          }
        >
          {!late && !street && (
            <div>Today’s 3 Kanji · {today.map((v) => v.text).join('　')}</div>
          )}
          {near ? (
            <button onClick={() => interact(near)}>
              [E] {near}
              {near === 'Front Door' && late ? ' · Home for the night' : ''}
            </button>
          ) : (
            'WASD move · Drag to look · C camera · E use'
          )}
        </div>
      )}
      {modal && (
        <div className="absolute inset-0 grid place-items-center bg-slate-900/60 z-30">
          <section
            role="dialog"
            className={
              panel + ' daily w-[min(420px,94vw)] max-h-[90vh] overflow-auto'
            }
          >
            <style>
              {
                '.daily button{background:#12685f;padding:9px 14px;margin:8px 6px 0 0;border-radius:9px}.daily h2{font-size:24px;font-weight:bold;margin:10px 0}.daily p{margin:12px 0}'
              }
            </style>
            {modal === 'sleep' ? (
              <SleepReportModal p={p} wake={next} />
            ) : modal === 'tv' ? (
              <TvListeningModal p={p} shows={pack?.tvShows} close={close} />
            ) : late && prop === 'Study Desk' ? (
              <ReadingDeskModal p={p} pack={pack} enabled={s.ruby} close={close} />
            ) : (
              <>
                <small>{prop}</small>
                {item ? (
                  <>
                    <h2>{item.text}</h2>
                    <p>{item.meaning}</p>
                    <button onClick={() => speak(item.text, p.lang)}>▶</button>
                    {(['Again', 'I know it'] as const).map((grade) => (
                      <button
                        key={grade}
                        onClick={() => {
                          gradeWord(p, item.text, item.meaning, grade)
                          p.reviewed = { ...p.reviewed, [item.text]: p.day }
                          record(
                            p,
                            today.includes(item) ? 'Kanji' : 'Vocab',
                            grade === 'I know it',
                            Date.now() - start.current,
                          )
                          close()
                        }}
                      >
                        {grade}
                      </button>
                    ))}
                  </>
                ) : (
                  <p>
                    {prop === 'TV' ? 'Tune in tonight' : 'No card available'}
                  </p>
                )}
                <button onClick={close}>Close</button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}
