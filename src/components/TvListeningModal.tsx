import { useEffect, useState, useRef } from 'react'
import { record, type Profile } from '../services/storageService'
import { speak } from '../services/speechService'
import { adaptation } from '../ml/mlEngine'

export function entries(value: unknown): unknown[] {
  return Array.isArray(value)
    ? value
    : value && typeof value === 'object'
      ? Object.values(value)
      : []
}
export function field(value: unknown, ...keys: string[]): string {
  if (typeof value === 'string') return value
  const obj = value as Record<string, unknown> | undefined
  for (const key of keys) {
    const v = obj?.[key]
    if (typeof v === 'string') return v
    if (Array.isArray(v))
      return v.map((line) => field(line, 'text', 'line', 'sentence')).join(' ')
  }
  return ''
}
type Question = {
  question?: string
  prompt?: string
  options?: string[]
  choices?: string[]
  answer?: string | number
  correct?: string | number
  answerIndex?: number
  correctIndex?: number
}
type Show = Question & { questions?: Question[]; quiz?: Question[] | Question }
export function TvListeningModal({
  p,
  shows,
  close,
  playbackRate,
  showSubtitles,
}: {
  p: Profile
  shows: unknown
  close: () => void
  playbackRate?: number
  showSubtitles?: boolean
}) {
  const learned = adaptation(p)
  const rate = playbackRate ?? learned.playbackRate
  const subtitles = showSubtitles ?? !(learned.cluster === 'Fast-Track' && learned.y_hat > 0.75)
  const list = entries(shows) as Show[]
  const show = list[p.day % list.length]
  const script = (show: Show) =>
    field(
      show,
      'script',
      'transcript',
      'text',
      'dialogue',
      'lines',
      'audioText',
      'sentence',
      'content',
      'subtitles',
      'story',
      'line',
      'audio',
      'body',
      'caption',
      'news',
      'passage',
    )
  const line =
    script(show) ||
    {
      ja: '明日は朝から雨です。傘を持って出かけましょう。',
      en: 'Rain is expected tomorrow morning. Bring an umbrella.',
      fr: 'Demain matin, il va pleuvoir. Prenez un parapluie.',
      es: 'Mañana por la mañana va a llover. Lleva un paraguas.',
      ko: '내일 아침에는 비가 옵니다. 우산을 챙기세요.',
      zh: '明天早上会下雨。请带好雨伞。',
    }[p.lang]
  const title = field(show, 'title', 'name') || 'Evening news'
  const [choice, set] = useState(-1)
  const start = useRef(Date.now())
  const play = () => speak(line, p.lang, rate)
  useEffect(() => {
    if (line) play()
    return () => window.speechSynthesis?.cancel()
  }, [line])
  const q =
    show?.questions?.[0] ??
    (Array.isArray(show?.quiz) ? show.quiz[0] : show?.quiz) ??
    show
  const options = q?.options ?? q?.choices
  const answer = q?.answerIndex ?? q?.correctIndex ?? q?.answer ?? q?.correct
  const actual =
    typeof answer === 'number'
      ? answer
      : Array.isArray(options)
        ? options.indexOf(String(answer))
        : -1
  const valid =
    options && Array.isArray(options) && actual >= 0 && actual < options.length
  const words = line.split(/\s+|[。！？、,.!?]/).filter(Boolean)
  const token = script(show) ? (words.find((w) => w.length > 2) ?? line) : '☔'
  const correct = valid ? actual : p.day % 2
  const distractor =
    list.map(script).find((v) => v && !line.includes(v)) ||
    (script(show) ? Array.from(token).reverse().join('') : '☀️')
  const choices = valid ? options! : [token, distractor]
  if (!valid && correct === 1) choices.reverse()
  return (
    <>
      <style>
        {
          '@keyframes broadcast{from{transform:translateX(0)}to{transform:translateX(230%)}}'
        }
      </style>
      <div
        style={{
          background: 'linear-gradient(125deg,#0b2444,#147699)',
          padding: 20,
          overflow: 'hidden',
          borderRadius: 12,
        }}
      >
        <small>● ON AIR　/　CH 03</small>
        <h2>{title}</h2>
        <div
          style={{
            background: '#f8c36d',
            width: '30%',
            height: 4,
            animation: 'broadcast 3s infinite alternate',
          }}
        />
        {subtitles && <p>{line}</p>}
      </div>
      {line ? (
        <>
          <button onClick={play}>▶ Replay</button>
          <p>
            {valid
              ? field(q, 'question', 'prompt', 'text') ||
                'Choose the best answer'
              : script(show)
                ? 'Which phrase did you hear?'
                : 'What is the forecast?'}
          </p>
          {choices.map((o, i) => (
            <button
              key={i}
              disabled={choice >= 0}
              onClick={() => {
                set(i)
                record(
                  p,
                  'Listening',
                  i === correct,
                  Date.now() - start.current,
                )
              }}
            >
              {o}
            </button>
          ))}
          {choice >= 0 && (
            <p>
              {choice === correct ? 'Correct!' : 'Answer · ' + choices[correct]}
            </p>
          )}
        </>
      ) : (
        <p>Show unavailable</p>
      )}
      <button onClick={close}>Turn off TV</button>
    </>
  )
}
