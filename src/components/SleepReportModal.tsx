import { skills, type Profile } from '../services/storageService'
import { forecast } from '../ml/forecast'
export function SleepReportModal({
  p,
  wake,
}: {
  p: Profile
  wake: () => void
}) {
  const outlook = forecast(p)
  const weakest = skills.reduce((a, b) =>
    outlook.mastery[a] <= outlook.mastery[b] ? a : b,
  )
  return (
    <>
      <small>
        DAY {p.day - 1}　/　{p.streak} day streak
      </small>
      <h2>Sleep report</h2>
      <strong className="rounded-full bg-emerald-800 px-3 py-1">
        Learner cluster ·{' '}
        {outlook.cluster}
      </strong>
      <p>HMM mastery</p>
      {skills.map((k) => (
        <label
          key={k}
          style={{
            display: 'grid',
            gridTemplateColumns: '6em 1fr 3em',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {k}
          <progress
            style={{ width: '100%', accentColor: '#54dfbd' }}
            value={outlook.mastery[k] * 100}
            max={100}
          />
          {Math.round(outlook.mastery[k] * 100)}%
        </label>
      ))}
      <p className="text-amber-300">Weakest skill · {weakest}</p>
      <p>Time to next rank · {outlook.daysToNextRank} practice days</p>
      <small>JLPT ready (all five skills ≥ 80%) · {outlook.daysToJlptReady} practice days</small>
      <div>
        <button onClick={wake}>Wake Up Next Day</button>
      </div>
    </>
  )
}
