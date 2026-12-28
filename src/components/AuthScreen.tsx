import React, { useEffect, useState } from 'react'
import { authenticate, ensureAnonymousSession, logout, type Account } from '../services/authService'
import {
  key,
  languages,
  seeds,
  ranks,
  save,
  restore,
  loadCloudProfile,
  reviewKey,
  record,
  skills,
  isDemoAccount,
  activateProfile,
  resetDemoProgress,
  type Lang,
  type Profile,
} from '../services/storageService'
import { PlacementModal, type Pack } from './PlacementModal'
import { speak } from '../services/speechService'
import { loadLearningItems } from '../services/contentService'
import { subscribeSync, syncStatus, syncFailed } from '../services/syncStatus'
import './auth.css'

function SyncBadge() {
  const status = React.useSyncExternalStore(subscribeSync, syncStatus)
  const labels = { 'cloud-account': 'Cloud (Account)', 'cloud-guest': 'Cloud (Guest)',
    'local-fallback': 'Local', 'sync-error': 'Sync Error' }
  return <span role="status" className={'inline-block rounded-full px-2 py-1 text-xs ' +
    (status === 'sync-error' ? 'bg-red-900 text-white' : status === 'local-fallback'
      ? 'bg-slate-700 text-white' : 'bg-emerald-800 text-white')}>{labels[status]}</span>
}

const roles = ['', '店長', '副店長', 'シフトリーダー', 'バイト', '新人バイト']
export function AuthScreen({
  start,
  rank,
  game,
}: {
  start: (p: Profile) => void
  rank: (n: number) => void
  game: (sign?: Pack['signage']) => React.ReactNode
}) {
  const [account, login] = useState<Account>()
  const [p, user] = useState<Profile>()
  const [chosen, choose] = useState(false)
  const [lang, select] = useState<Lang>('ja')
  const [pack, load] = useState<Pack>()
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const [menu, open] = useState(false)
  const [skip, test] = useState(false)
  const [, refresh] = useState(0)
  const [since, time] = useState(Date.now())
  const update = () => refresh((n) => n + 1)
  useEffect(() => {
    if (!p) return
    let active = true
    load(undefined)
    const cache = 'pack:' + lang
    async function apply(data: Pack) {
      const kanjiLab = await loadLearningItems(lang, p?.level ?? 5, data.kanjiLab)
      if (active) load({ ...data, kanjiLab })
    }
    fetch('/languages/' + lang + '.json')
      .then((r) => r.json())
      .then((data) => {
        localStorage.setItem(cache, JSON.stringify(data))
        void apply(data)
      })
      .catch(() => {
        if (active) {
          const data = localStorage.getItem(cache)
          if (data) void apply(JSON.parse(data))
          else warn('Pack unavailable. Reconnect or choose another language.')
        }
      })
    return () => {
      active = false
    }
  }, [lang, p, p?.level])
  useEffect(() => {
    const request = () => {
      if (p) test(true)
    }
    window.addEventListener('skip-test', request)
    window.addEventListener('rank-change', update)
    return () => {
      window.removeEventListener('skip-test', request)
      window.removeEventListener('rank-change', update)
    }
  }, [p])

  const flags = (
    <select
      aria-label="Study language"
      value={lang}
      onChange={(e) => {
        const l = e.target.value as Lang
        warn('')
        choose(true)
        select(l)
        if (p) {
          p.lang = l
          save(p)
        }
      }}
    >
      {Object.entries(languages).map(([l, label], i) => (
        <option key={l} value={l}>
          {label} · {i < 2 ? 'Full Pack' : 'Starter Pack'}
        </option>
      ))}
    </select>
  )
  async function enter(a: Account) {
    const data = restore(a.demoSlot ?? a.id, lang)
    activateProfile(data, !!a.online, a.id)
    if (a.online) await loadCloudProfile(data)
    if (chosen) Object.assign(data, { lang })
    if (data.day) start(data)
    else save(data)
    login(a)
    user(data)
    select(data.lang)
    warn('')
  }
  async function quickLogin(id: string) {
    wait(true)
    try {
      let a: Account = { id }
      if (isDemoAccount(id)) {
        a.demoSlot = id
        try {
          const session = await ensureAnonymousSession(id)
          a = { id: session.user.id, demoSlot: id, online: true }
        } catch (error) {
          syncFailed('guest login', error)
        }
      }
      await enter(a)
    } catch {
      warn('Could not load local progress.')
    } finally { wait(false) }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    wait(true)
    try {
      await enter(
        await authenticate(
          String(fields.get('email')),
          String(fields.get('password')),
          (e.nativeEvent as SubmitEvent).submitter?.id === 'register',
        ),
      )
    } catch (err) {
      warn((err as Error).message)
    } finally {
      wait(false)
    }
  }
  function resetDemo() {
    if (!p || !isDemoAccount(p.id)) return
    if (!confirm('Reset this demo account to a fresh Day 1 start?')) return
    resetDemoProgress(p.id, p.lang)
    window.location.reload()
  }
  if (!account || !p)
    return (
      <main className="grove">
        <form className="study" onSubmit={submit}>
          <small>木漏れ日　 /　 LANGUAGE STUDIO</small>
          <h2>KOMOREBI</h2>
          {flags}
          <input
            name="email"
            required
            type="email"
            placeholder="Student email"
            aria-label="Email"
          />
          <input
            name="password"
            required
            type="password"
            minLength={6}
            placeholder="Password · 6+ characters"
            aria-label="Password"
          />
          <button disabled={busy}>Log in →</button>
          <button disabled={busy} id="register">
            Register
          </button>
          <p role="alert">{error}</p>
        </form>
        <details className="study viva">
          <summary>Viva Quick-Login</summary>
          {Object.entries(seeds).map(([id, value]) => (
            <button
              disabled={busy}
              className="choice"
              key={id}
              onClick={() => void quickLogin(id)}
            >
              {id}　
              {id === 'examiner'
                ? 'Rank controls'
                : isDemoAccount(id)
                  ? roles[Number(id.slice(-1))] + ' · Day 1 · Clean start'
                : value
                  ? roles[Number(id.slice(-1))] +
                    ' · ' +
                    value +
                    '% ' +
                    (value < 40
                      ? 'Struggling'
                      : value < 75
                        ? 'Steady'
                        : 'Fast-Track')
                  : 'Day 0'}
            </button>
          ))}
        </details>
      </main>
    )
  function applyApprovedLevel(n: number) {
    if (!p || !ranks.includes(n)) return
    p.interview = false
    if (!p.day) {
      p.level = n
      p.day = 1
      start(p)
    } else {
      rank(n)
    }
    test(false)
    open(false)
    update()
  }
  const leave = (remove = false) =>
    logout(account, remove, () => {
      localStorage.removeItem(key(account.demoSlot ?? account.id))
      localStorage.removeItem(key(account.demoSlot ?? account.id) + ':shift')
    }).catch((e) => warn(e.message))
  const modal = !p.day || skip
  return (
    <>
      {p.day > 0 && game(pack?.signage)}
      <nav className="study toolbar" onKeyDown={(e) => e.stopPropagation()}>
        {account.id === 'examiner' &&
          ranks.map((n) => (
            <button key={n} onClick={() => { if (account.id === 'examiner') applyApprovedLevel(n) }}>
              N{n}
            </button>
          ))}
        {!modal && (
          <button
            onClick={() => {
              open(!menu)
              time(Date.now())
            }}
          >
            Study · N{p.level}
          </button>
        )}
        {flags}
        <SyncBadge />
        {!modal && p.level > 1 && (
          <button onClick={() => test(true)}>Skip ↑</button>
        )}
        {!modal && menu && (
          <section>
            <b>
              {account.email || p.id} · {account.online ? 'Supabase' : 'Local'}{' '}
              · {p.streak} day streak
            </b>
            <p>
              {skills
                .map((k) => k + ' ' + Math.round(p.mastery[k]) + '%')
                .join(' · ')}
            </p>
            <h3>Kanji Lab · {pack?.meta.pack}</h3>
            {pack?.kanjiLab.map((item) => {
              const id = reviewKey(lang, item.text)
              return (
                <div key={id}>
                  <button onClick={() => speak(item.text, lang)}>
                    {item.text} ▶
                  </button>{' '}
                  {item.meaning} {item.meaning_mm && <small>{item.meaning_mm}</small>}
                  {(['Again', 'I know it'] as const).map((label) => (
                    <button
                      key={label}
                      onClick={() => {
                        p.cards[id] = label
                        record(
                          p,
                          'Kanji',
                          label === 'I know it',
                          Date.now() - since,
                        )
                        time(Date.now())
                        update()
                      }}
                    >
                      {p.cards[id] === label ? '✓ ' : ''}
                      {label}
                    </button>
                  ))}
                </div>
              )
            })}
            <button onClick={() => leave()}>{account.demoSlot ? 'Leave Demo' : 'Log out'}</button>
            {isDemoAccount(p.id) && (
              <button onClick={resetDemo}>Reset Demo Progress · Day 1</button>
            )}
            <button
              onClick={() => {
                if (confirm('Delete this account and its saved progress?'))
                  leave(true)
              }}
            >
              {account.demoSlot && !account.online ? 'Delete local Demo progress' : 'Delete account'}
            </button>
          </section>
        )}
        {error && <p>{error}</p>}
      </nav>
      {modal && (
        <main className="grove" onKeyDown={(e) => e.stopPropagation()}>
          {pack ? (
            <PlacementModal
              key={lang}
              p={p}
              pack={pack}
              onPass={applyApprovedLevel}
              cancel={() => (skip ? test(false) : leave())}
            />
          ) : (
            <button onClick={() => leave()}>{account.demoSlot ? 'Leave Demo' : 'Log out'}</button>
          )}
        </main>
      )}
    </>
  )
}

