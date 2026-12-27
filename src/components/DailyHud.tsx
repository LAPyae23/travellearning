import { ReadingDeskModal, type Passage } from './ReadingDeskModal'
import { morningReady, eveningReady } from '../game/shift'
import { KanjiLabTab, type Card } from './KanjiLabTab'
import { useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ApartmentScene, furniture } from '../game/ApartmentScene'
import type { Shift } from '../game/shift'
import {
  save, gradeWord,
  advanceDay,
  phases,
  record,
  dailyModal,
  reviewKey,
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
  'Review the picture board before work',
  'Walk to Komorebi 24',
  'Complete your rank checklist',
  'Walk home to 203',
  'Complete desk study and TV listening',
  'Review your progress',
]
const panel = 'rounded-xl bg-slate-950/90 text-white shadow-xl p-4'
export function Tracker({labels,count,finish,checks}:{labels:string[],count:number,finish:string,checks?:boolean[]}){
  return <aside className="absolute left-2 top-16 z-10 w-[31%] max-w-72 rounded-xl bg-slate-950/90 p-3 text-xs text-white pointer-events-none">
    <b className="text-amber-300">Quest Tracker · Step {Math.min(count+1,labels.length)}/{labels.length}</b>
    {labels.map((label,i)=><div key={i} className="mt-1">{(checks?.[i]??i<count)?'[✔]':'[ ]'} {label}</div>)}
    <div className="mt-2 text-emerald-300">Next: Go to {labels[count]??finish}</div>
  </aside>
}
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
        ' absolute top-16 w-[32%] left-1/2 -translate-x-1/2 z-20 text-center text-sm'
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
            onChange={(e) => {
              e.currentTarget.blur()
              jump(e.currentTarget.value as Phase)
            }}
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
  const before = useRef(new Set(p.logs))
  const [warning,warn]=useState(''),[pulse,flash]=useState(0)
  const [lab,showLab]=useState(false)
  // Replaced the key={p.phase} remount with a local state reset so the 3D Canvas
  // and drei <Html> roots stay mounted across phase changes (avoids root.unmount races).
  useEffect(() => {
    focus(''); open(''); warn(''); showLab(false)
  }, [p.phase])
  const progress=p as Profile & {labDay?:number,readingDay?:number,tvDay?:number}
  const evening=[progress.readingDay===p.day,progress.labDay===p.day,progress.tvDay===p.day]
  const sleepReady=eveningReady(evening[0],evening[1],evening[2])
  const street = p.phase.startsWith('COMMUTE')
  const late = p.phase === 'COMMUTE_HOME' || p.phase === 'EVENING_APARTMENT'
  const modal = dailyModal(p.phase, prop==='Picture Board'?'Study Desk':prop)
  const raw = [...entries(pack?.kanjiLab),...entries(pack?.apartmentVocab)]
  const items = raw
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
        reading:field(v,'reading','kana','pronunciation'),
        meaning,
        name: furniture[index >= 0 && index < 6 ? index : i % 6][0],
      }
    })
    .filter((v,i,list) => v.text && list.findIndex(w=>w.text===v.text)===i)
  for(const [text,reading,meaning] of [['日','ひ','Sun'],['月','つき','Moon'],['水','みず','Water']]){
    if(items.length<3&&!items.some(v=>v.text===text))items.push({text,reading,meaning,name:'Study Desk'})
  }
  const pool=pack?.kanjiLab && pack.kanjiLab.length>=3?items.slice(0,pack.kanjiLab.length):items
  const today = Array.from(
    { length: Math.min(3, items.length) },
    (_, i) => pool[(p.day * 3 + i) % pool.length],
  )
  const checked=today.map(v=>p.reviewed?.[reviewKey(p.lang,v.text)]===p.day)
  const ready=morningReady(checked.filter(Boolean).length)
  const checks=late?evening:checked
  const step=checks.includes(false)?checks.indexOf(false):3
  const target=late?(sleepReady?'Bed':step<2?'Study Desk':'TV'):ready?'Front Door':'Picture Board'
  const extras = Object.entries(p.glosses ?? {})
    .filter(([id]) => id.startsWith(`${p.lang}:`))
    .map(([id, meaning]) => ({text:id.slice(p.lang.length+1), reading:"", meaning, name:'Study Desk' as const}))
    .filter(v => !items.some(item => item.text === v.text))
  const due = [...extras, ...items].filter(
    (v) => p.cards[reviewKey(p.lang,v.text)] === 'Again' && p.reviewed?.[reviewKey(p.lang,v.text)] !== p.day,
  )
  const marked = [
    ...due,
    ...today.filter((v) => p.reviewed?.[reviewKey(p.lang,v.text)] !== p.day),
  ]
  const item =
    prop==='Picture Board' ? today[step%3] : late && prop === 'Study Desk'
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
    warn('')
    if(!street&&p.id!=='examiner'){
      const message=late&&name==='TV'&&step<2?'🔒 Complete Study Desk (Reading + Kanji Lab) first!':
        name==='Front Door'&&!late&&!ready?"🔒 Finish Today's 3 Kanji review before going to work!":
        name==='Bed'&&late&&!sleepReady?'🔒 Complete Study Desk (Reading + Kanji Lab) and TV Listening before sleeping!':''
      if(message){warn(message);flash(performance.now()+1400);return}
    }
    before.current=new Set(p.logs)
    showLab(late&&name==='Study Desk'&&step===1)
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
  function captureAnswers() {
    if(late){
      const recent=p.logs.filter(log=>!before.current.has(log))
      const answered=(skill:string)=>recent.some(log=>Object.values(log).includes(skill))
      if(prop==='Study Desk'&&answered('Reading'))progress.readingDay=p.day
      if(prop==='TV'&&answered('Listening'))progress.tvDay=p.day
      if(recent.length)save(p)
    }
  }
  function close(){
    captureAnswers()
    open('')
  }
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          visibility: modal === 'sleep' ? 'hidden' : 'visible',
          pointerEvents: modal === 'sleep' ? 'none' : 'auto',
        }}
      >
        <Canvas camera={{ position: [0, 1.62, 1.6], fov: 74, near: 0.04, far: 80 }}>
          <ApartmentScene
            {...{ s, street, late, focus }}
            {...{today,target,pulse}}
            paused={!!modal}
            useProp={interact}
          />
        </Canvas>
      </div>
      <Banner p={p} jump={jump} />
      {!modal&&<Tracker labels={street?[late?'Apartment 203':'Komorebi 24']:late?['Study Desk · Daily Reading','Study Desk · Kanji Mini-Lab','TV · Listening']:today.map(v=>'Picture Board · '+v.text)} checks={street?undefined:checks} count={street?0:step} finish={target}/>}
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
          {warning&&performance.now()<pulse+3000&&<div role="alert" className="text-amber-300">{warning}</div>}
          {near ? (
            <button onClick={() => interact(near)}>
              [E] {near} {p.id!=='examiner'&&((near==='Front Door'&&!late&&!ready)||(near==='Bed'&&late&&!sleepReady))?'LOCKED 🔒':''}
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
            role="dialog" onClick={captureAnswers}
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
              lab?<><KanjiLabTab p={p} cards={pack?.kanjiLab?.length?pack.kanjiLab:today}/><button onClick={close}>Close</button></>:
              <><button onClick={()=>showLab(true)}>Kanji Mini-Lab</button><ReadingDeskModal p={p} pack={pack} enabled={s.ruby} close={close} /></>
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
                          p.reviewed = { ...p.reviewed, [reviewKey(p.lang,item.text)]: p.day }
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

