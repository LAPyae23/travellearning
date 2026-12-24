import { skills, type Profile } from '../services/storageService'
export function SleepReportModal({
  p,
  wake,
}: {
  p: Profile
  wake: () => void
}) {
  const weakest = skills.reduce((a, b) =>
    p.mastery[a] <= p.mastery[b] ? a : b,
  )
  const average =
    skills.reduce((sum, k) => sum + p.mastery[k], 0) / skills.length
  return (
    <>
      <small>
        DAY {p.day - 1}　/　{p.streak} day streak
      </small>
      <h2>Sleep report</h2>
      <strong className="rounded-full bg-emerald-800 px-3 py-1">
        Learner cluster ·{' '}
        {average >= 80
          ? 'Advanced'
          : average >= 45
            ? 'Developing'
            : 'Foundation'}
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
            value={p.mastery[k]}
            max={100}
          />
          {Math.round(p.mastery[k])}%
        </label>
      ))}
      <p className="text-amber-300">Weakest skill · {weakest}</p>
      <small>Time to mastery · Forecast pending</small>
      <div>
        <button onClick={wake}>Wake Up Next Day</button>
      </div>
    </>
  )
}
