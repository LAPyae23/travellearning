import React, { useEffect, useMemo, useState } from 'react'
import { Shift } from '../game/shift'
import { coin, cost, drills, packs } from '../ml/engine'
import { adaptation, getTrainedModel, modelMetrics } from '../ml/mlEngine'
import { forecast } from '../ml/forecast'
import { canExportAll, exportAllTelemetryCsv, exportTelemetryCsv, type Profile } from '../services/storageService'

const pct = (value: number) => Math.round(value * 100) + '%'
function downloadCsv(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url; link.download = filename; link.click()
  URL.revokeObjectURL(url)
}
function Trajectory({ p }: { p: Profile }) {
  const outlook = forecast(p)
  const points = (field: 'daily' | 'alternateDays') =>
    outlook.whatIfDaily.map((row, i) => {
      const x = 8 + i * 9.45
      const alt = outlook.whatIfAlternateDays[i]?.alternateDays ?? 0
      return `${x},${102 - (field === 'daily' ? row.daily : alt) * 90}`
    }).join(' ')
  const daily = points('daily'), alternate = points('alternateDays')
  return <article>
    <strong>Trajectory &amp; What-If · 30 days</strong>
    <svg viewBox="0 0 300 112" role="img" aria-label="Daily and alternate-day mastery projections" className="w-full max-w-xl">
      <path d="M8 30H292M8 66H292M8 102H292" stroke="currentColor" opacity=".18" />
      <polyline points={daily} fill="none" stroke="#54dfbd" strokeWidth="3" />
      <polyline points={alternate} fill="none" stroke="#f6bf65" strokeWidth="3" strokeDasharray="5 4" />
    </svg>
    <small>● Daily practice　　<span className="text-amber-200">● Alternate days</span></small>
    <p>{outlook.daysToNextRank} days to next rank · {outlook.daysToJlptReady} days to JLPT ready</p>
  </article>
}
function Lab({ s, p }: { s: Shift; p: Profile }) {
  const [admin, setAdmin] = useState(false)
  const [exportError, setExportError] = useState('')
  useEffect(() => {
    let current = true
    setAdmin(false)
    void canExportAll(p).then(ok => { if (current) setAdmin(ok) })
    return () => { current = false }
  }, [p])
  const learned = adaptation(p), model = getTrainedModel()
  const metrics = modelMetrics()
  const metricText = Object.entries(metrics).map(([key, value]) => `${key}: ${value}`).join(' · ')
  async function exportCsv(all: boolean) {
    setExportError('')
    try {
      const contents = await (all ? exportAllTelemetryCsv(p) : exportTelemetryCsv(p))
      downloadCsv(all ? 'thesis-pilot-students.csv' : 'thesis-telemetry.csv', contents)
    } catch {
      setExportError('Export unavailable. Check your connection and account permissions.')
    }
  }
  return <><h2>AI Learning Lab · {s.logs.length} checkout attempts</h2>
    <p>Offline trained-model inference · {model.meta.metrics.source ?? 'trained model'}</p>
    <div className="tiles">
      <article><strong>K-Means · learner cluster</strong><p>{learned.cluster}</p><small>Nearest centroid from normalized five-skill profile.</small></article>
      <article><strong>5-skill HMM/BKT · mastery</strong>{Object.entries(learned.mastery).map(([skill, value]) => <div key={skill}>{skill} · {pct(value)}</div>)}</article>
      <article><strong>MLP · next success</strong><p>{pct(learned.y_hat)}</p><small>ReLU → Sigmoid · output in 0–1.</small></article>
      <article><strong>Trained model metrics</strong><p>{metricText || 'Metrics unavailable in model file.'}</p></article>
      <article><Trajectory p={p}/></article>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <button onClick={() => void exportCsv(false)}>Export My Thesis CSV</button>
      {exportError && <p role="alert">{exportError}</p>}
      {admin && <button onClick={() => void exportCsv(true)}>Export All Pilot Students CSV</button>}
      <button onClick={() => { s.audioOnly = !s.audioOnly; s.render() }}>Audio-only checkout · {s.audioOnly ? 'On' : 'Off'}</button>
    </div>
  </>
}
function Quiz({ s }: { s: Shift }) {
  const clock = React.useRef(performance.now())
  const [answers, set] = useState<number[]>([]), [msg, note] = useState('')
  const i = answers.length, q = drills[s.drill]
  const order = useMemo(() => { const n = Math.floor(Math.random() * 3); return [n, (n + 1) % 3, (n + 2) % 3] }, [i, msg])
  if (!q) return <p>No practice pack selected.</p>
  if (answers.length) return <><h2>正解！　{q[1]}</h2><button onClick={() => { set([]); note(''); clock.current = performance.now() }}>Next →</button></>
  return <><p>{msg || 'Local practice'}</p><h2>{q[0]}</h2>
    {order.map(j => <button className="choice" key={j} onClick={() => {
      const elapsed = (performance.now() - clock.current) / 1000
      s.elapsed = elapsed; clock.current = performance.now()
      s.record([3, 1, 0][s.drill] ?? 1, j === 0)
      if (j !== 0) { s.beep(false); note('Try again'); return }
      s.beep(true); set([1])
    }}>{q[j + 1]}</button>)}
  </>
}
const apps = ['Adaptive Placement / Retake', 'AI Learning Lab', 'Practice packs']
export function Terminal({ s, p }: { s: Shift; p: Profile }) {
  const [app, open] = useState(-1), practice = s.drill >= 0
  function leave() { s.pc = false; s.drill = -1; s.render() }
  function openApp(index: number) {
    if (index === 0) {
      leave()
      window.dispatchEvent(new Event('skip-test'))
      return
    }
    open(index)
  }
  return <div className={'terminal ' + (practice ? 'practice' : '')}>
    <header><button onClick={() => open(-1)}>◈　KOMOREBI OS</button><span>N{s.level}　 ¥{s.balance.toLocaleString()}　● {s.coins}</span><button onClick={leave}>Exit　×</button></header>
    {s.storageError && <p>Local saving unavailable.</p>}
    <main>
      {practice ? <Quiz s={s}/> : app === 1 ? <Lab s={s} p={p}/> : app === 2 ? <><h2>Practice packs</h2><p>Visit a counter to practice. Each pack adds three practice products beside the PC.</p>
        <div className="tiles">{packs.slice(3).map((name, index) => {
          const i = index + 3, owned = s.owned.includes(i), can = s.balance >= cost[i] && s.coins >= coin[i]
          return <article key={name}><strong>{i >= 3 ? 'N' + (8 - i) + ' · ' : ''}{name}</strong>
            {owned ? 'On shelf ✓' : <button disabled={!can} onClick={() => {
              if (s.owned.includes(i) || s.balance < cost[i] || s.coins < coin[i]) return
              s.balance -= cost[i]; s.coins -= coin[i]; s.owned = [...s.owned, i]; s.save(); s.render()
            }}>Unlock · ¥{cost[i]} + {coin[i]} coins</button>}</article>
        })}</div></> : <div className="desktop"><p>木漏れ日　 /　 Learning station</p>{apps.map((name, i) => <button key={i} onClick={() => openApp(i)}><b>{['あ', '⌁', '本'][i]}</b>{name}</button>)}</div>}
    </main>
  </div>
}
