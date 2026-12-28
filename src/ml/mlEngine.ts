import type { Profile, Skill } from '../services/storageService'

export const MODEL_SKILLS: Skill[] = [
  'Vocab', 'Speaking', 'Reading', 'Listening', 'Kanji',
]
export type Cluster = 'Struggling' | 'Steady' | 'Fast-Track'
export type TrainedModel = {
  meta: { metrics: Record<string, number | string> }
  scaler: { features: string[]; mean: number[]; scale: number[] }
  kmeans: { centers: number[][]; labels: string[] }
  hmm_bkt: { p_init: number[]; p_learn: number[]; p_guess: number[]; p_slip: number[] }
  mlp: { W1: number[][]; b1: number[]; W2: number[][]; b2: number[] }
}
const fallback: TrainedModel = {
  meta: { metrics: { source: 'offline fallback', accuracy: 0.78, loss: 0.22 } },
  scaler: { features: ['Vocab','Speaking','Reading','Listening','Kanji','Vocab accuracy','Speaking accuracy','Reading accuracy','Listening accuracy','Kanji accuracy'], mean: Array(10).fill(0.5), scale: Array(10).fill(0.5) },
  kmeans: { centers: [
    [0.2, 0.2, 0.2, 0.2, 0.2],
    [0.55, 0.55, 0.55, 0.55, 0.55],
    [0.88, 0.88, 0.88, 0.88, 0.88],
  ], labels: ['Struggling','Steady','Fast-Track'] },
  hmm_bkt: {
    p_init: Array(5).fill(0.25), p_learn: Array(5).fill(0.08),
    p_guess: Array(5).fill(0.2), p_slip: Array(5).fill(0.1),
  },
  mlp: {
    W1: Array.from({ length: 6 }, (_, h) => Array.from({ length: 10 }, (_, i) =>
      (h + i) % 3 === 0 ? 0.12 : (h - i) % 3 === 0 ? -0.08 : 0.04)),
    b1: Array(6).fill(0.02), W2: [Array(6).fill(0.16)], b2: [0.05],
  },
}
let active = fallback
let loading: Promise<TrainedModel> | undefined
const sigmoid = (x: number) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))))
const finiteVector = (value: unknown, count: number, fallbackValue: number) =>
  Array.from({ length: count }, (_, i) => {
    const n = Array.isArray(value) ? Number(value[i]) : Number(value)
    return Number.isFinite(n) ? n : fallbackValue
  })
function matrix(value: unknown): number[][] {
  return Array.isArray(value) ? value.filter(Array.isArray).map(row => row.map(Number)) : []
}
function normalize(raw: any): TrainedModel | null {
  const centers = matrix(raw?.kmeans?.centers ?? raw?.kmeans?.centroids ?? raw?.kmeans?.cluster_centers)
  let W1 = matrix(raw?.mlp?.W1), W2 = matrix(raw?.mlp?.W2)
  if (!centers.length || !W1.length || !W2.length) return null
  const scalerMean = raw?.scaler?.mean ?? raw?.scaler?.mean_
  const featureCount = Array.isArray(scalerMean) ? scalerMean.length : 0
  if (featureCount && W1.length === featureCount && W1[0]?.length !== featureCount)
    W1 = W1[0].map((_, col) => W1.map(row => row[col]))
  if (W2.length === W1.length && W2[0]?.length === 1)
    W2 = [W2.map(row => row[0])]
  const inCount = Math.max(1, featureCount || W1[0]?.length || 1)
  const skills = raw?.hmm_bkt?.skills ?? {}
  const skillValues = (field: string, fallbackValue: number) => MODEL_SKILLS.map(skill => {
    const row = skills[skill]
    const value = row?.[field] ?? raw?.hmm_bkt?.[field]
    return Number.isFinite(Number(value)) ? Number(value) : fallbackValue
  })
  return {
    meta: { metrics: raw?.meta?.metrics && typeof raw.meta.metrics === 'object' ? raw.meta.metrics : {} },
    scaler: {
      features: Array.isArray(raw?.scaler?.features) ? raw.scaler.features.map(String) : [],
      mean: finiteVector(raw?.scaler?.mean ?? raw?.scaler?.mean_, inCount, 0),
      scale: finiteVector(raw?.scaler?.scale ?? raw?.scaler?.std ?? raw?.scaler?.scale_, inCount, 1).map(v => v || 1),
    },
    kmeans: { centers, labels: Array.isArray(raw?.kmeans?.labels) ? raw.kmeans.labels.map(String) : [] },
    hmm_bkt: {
      p_init: skills.Vocab ? skillValues('p_init', 0.25) : finiteVector(raw?.hmm_bkt?.p_init ?? raw?.hmm_bkt?.pL0 ?? raw?.hmm_bkt?.initial, 5, 0.25),
      p_learn: skills.Vocab ? skillValues('p_transit', 0.08) : finiteVector(raw?.hmm_bkt?.p_learn ?? raw?.hmm_bkt?.pT ?? raw?.hmm_bkt?.learn, 5, 0.08),
      p_guess: skills.Vocab ? skillValues('p_guess', 0.2) : finiteVector(raw?.hmm_bkt?.p_guess ?? raw?.hmm_bkt?.pG ?? raw?.hmm_bkt?.guess, 5, 0.2),
      p_slip: skills.Vocab ? skillValues('p_slip', 0.1) : finiteVector(raw?.hmm_bkt?.p_slip ?? raw?.hmm_bkt?.pS ?? raw?.hmm_bkt?.slip, 5, 0.1),
    },
    mlp: { W1, b1: finiteVector(raw?.mlp?.b1, W1.length, 0), W2,
      b2: finiteVector(raw?.mlp?.b2, W2.length, 0) },
  }
}
export function loadTrainedModel(): Promise<TrainedModel> {
  if (!loading) loading = fetch('/data/trained_models.json')
    .then(r => r.ok ? r.json() : null)
    .then(raw => (active = normalize(raw) ?? fallback))
    .catch(() => (active = fallback))
  return loading
}
export function getTrainedModel() { return active }
export function modelMetrics() { return active.meta.metrics }
export function bktMastery(profile: Profile, skill: Skill, model = active): number {
  const i = MODEL_SKILLS.indexOf(skill)
  const logs = (profile.logs ?? []).filter(r => r.hint !== 'peek' && r.skill === skill && !r.retries)
  const stored = Number(profile.mastery?.[skill] ?? 0)
  let p = logs.length ? model.hmm_bkt.p_init[i]
    : stored > 0 ? Math.max(0.001, Math.min(0.999, stored / 100)) : model.hmm_bkt.p_init[i]
  for (const row of logs) {
    const guess = model.hmm_bkt.p_guess[i], slip = model.hmm_bkt.p_slip[i]
    const known = p * (row.correct ? 1 - slip : slip)
    const unknown = (1 - p) * (row.correct ? guess : 1 - guess)
    const posterior = known / Math.max(1e-8, known + unknown)
    p = posterior + model.hmm_bkt.p_learn[i] * (1 - posterior)
  }
  return Math.max(0, Math.min(1, p))
}
function features(p: Profile, model: TrainedModel, mastery: number[]) {
  const accuracy = MODEL_SKILLS.map(skill => {
    const rows = (p.logs ?? []).filter(r => r.hint !== 'peek' && r.skill === skill && !r.retries).slice(-20)
    return rows.length ? rows.filter(r => r.correct).length / rows.length : mastery[MODEL_SKILLS.indexOf(skill)]
  })
  const history = p.logs ?? []
  const logs = history.filter(row => row.hint !== 'peek')
  const meanRt = logs.length ? logs.reduce((sum, row) => sum + row.response_time_ms, 0) / logs.length : 1000
  const meanRetries = logs.length ? logs.reduce((sum, row) => sum + row.retries, 0) / logs.length : 0
  // Legacy peek events contribute only to the hint feature.
  const since = history.length >= 1000 ? Date.parse(history[0].timestamp) : 0
  const peeks = (p.peekTimes ?? []).filter(time => time >= since).length
  const hints = history.reduce((n, row) => n + (row.hint === 'peek' ? 1 : row.hint_count ?? 0), peeks)
  const hintRate = hints / Math.max(1, logs.length)
  const named: Record<string, number> = {
    prior_acc: accuracy.reduce((sum, value) => sum + value, 0) / accuracy.length,
    log_rt: Math.log(Math.max(0.1, meanRt / 1000)), retries: meanRetries,
    hints: hintRate, log_practice: Math.log1p(logs.length),
    ...Object.fromEntries(MODEL_SKILLS.map((skill, i) => [skill, mastery[i]])),
    ...Object.fromEntries(MODEL_SKILLS.map((skill, i) => [`${skill} accuracy`, accuracy[i]])),
  }
  const defaults = [...mastery, ...accuracy]
  const names = model.scaler.features
  return names.length ? names.map((name, i) => named[name] ?? defaults[i] ?? 0) : defaults
}
function normalizeFeatures(input: number[], model: TrainedModel) {
  return input.map((v, i) => (v - (model.scaler.mean[i] ?? 0)) / (model.scaler.scale[i] ?? 1))
}
function distance(a: number[], b: number[]) {
  const n = Math.max(a.length, b.length)
  return Array.from({ length: n }, (_, i) => ((a[i] ?? 0) - (b[i] ?? 0)) ** 2).reduce((x, y) => x + y, 0)
}
function mlpForward(input: number[], model: TrainedModel) {
  const { W1, b1, W2, b2 } = model.mlp
  const hidden = W1.map((row, i) => Math.max(0, row.reduce((sum, weight, j) => sum + weight * (input[j] ?? 0), b1[i] ?? 0)))
  const outputs = W2.map((row, i) => sigmoid(row.reduce((sum, weight, j) => sum + weight * hidden[j], b2[i] ?? 0)))
  return Math.max(0, Math.min(1, outputs[0] ?? 0.5))
}
export function infer(profile: Profile, model = active) {
  const mastery = MODEL_SKILLS.map(skill => bktMastery(profile, skill, model))
  const input = features(profile, model, mastery)
  const scaled = normalizeFeatures(input, model)
  const centers = model.kmeans.centers
  const nearest = centers.map((c, i) => ({ i, d: distance(scaled.slice(0, c.length), c) })).sort((a, b) => a.d - b.d)[0]?.i ?? 0
  const ordered = centers.map((c, i) => ({ i, score: c.reduce((a, b) => a + b, 0) / Math.max(1, c.length) })).sort((a, b) => a.score - b.score)
  const tier = ordered.findIndex(c => c.i === nearest)
  const label = model.kmeans.labels[nearest]
  const cluster: Cluster = label === 'Struggling' || label === 'Fast-Track' || label === 'Steady'
    ? label : tier === 0 ? 'Struggling' : tier === ordered.length - 1 ? 'Fast-Track' : 'Steady'
  return { cluster, y_hat: mlpForward(scaled, model), mastery: Object.fromEntries(MODEL_SKILLS.map((skill, i) => [skill, mastery[i]])) as Record<Skill, number> }
}
export function adaptation(profile: Profile) {
  const result = infer(profile)
  return {
    ...result,
    hints: result.cluster === 'Struggling' || result.y_hat < 0.5 ? 'my' as const
      : result.cluster === 'Fast-Track' && result.y_hat > 0.75 ? 'off' as const : 'en' as const,
    playbackRate: result.cluster === 'Struggling' ? 0.8 : result.cluster === 'Fast-Track' ? 1.15 : 1,
    replyCushionSeconds: result.cluster === 'Struggling' ? 5 : 0,
    shoplifterBoost: result.y_hat > 0.8,
  }
}
void loadTrainedModel()
