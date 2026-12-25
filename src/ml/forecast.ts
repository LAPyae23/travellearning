import type { Profile, Skill } from '../services/storageService'
import { MODEL_SKILLS, bktMastery, infer, getTrainedModel } from './mlEngine.ts'

export type ForecastPoint = { day: number; daily: number; alternateDays: number }
export type MasteryForecast = {
  cluster: string
  daysToNextRank: number
  daysToJlptReady: number
  whatIfDaily: ForecastPoint[]
  whatIfAlternateDays: ForecastPoint[]
  mastery: Record<Skill, number>
}
const pct = (x: number) => Math.max(0, Math.min(1, x))
function expectedPractice(p: number, learn: number, guess: number, slip: number) {
  const correctChance = p * (1 - slip) + (1 - p) * guess
  const post = (correct: boolean) => {
    const known = p * (correct ? 1 - slip : slip)
    const unknown = (1 - p) * (correct ? guess : 1 - guess)
    const afterAnswer = known / Math.max(1e-8, known + unknown)
    return afterAnswer + learn * (1 - afterAnswer)
  }
  return pct(correctChance * post(true) + (1 - correctChance) * post(false))
}
function average(values: number[]) { return values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1) }
function simulate(start: number[], days: number, everyDay: boolean) {
  const model = getTrainedModel()
  const values = [...start]
  const points: ForecastPoint[] = [{ day: 0, daily: average(values), alternateDays: average(values) }]
  for (let day = 1; day <= days; day++) {
    if (everyDay || day % 2 === 1) values.forEach((v, i) => {
      values[i] = expectedPractice(v, model.hmm_bkt.p_learn[i], model.hmm_bkt.p_guess[i], model.hmm_bkt.p_slip[i])
    })
    points.push({ day, daily: everyDay ? average(values) : 0, alternateDays: everyDay ? 0 : average(values) })
  }
  return points
}
function daysUntil(start: number[], target: number, all = false) {
  const model = getTrainedModel(), values = [...start]
  for (let day = 0; day <= 3650; day++) {
    if (all ? values.every(value => value >= target) : average(values) >= target) return day
    values.forEach((v, i) => { values[i] = expectedPractice(v, model.hmm_bkt.p_learn[i], model.hmm_bkt.p_guess[i], model.hmm_bkt.p_slip[i]) })
  }
  return null
}
export function forecast(profile: Profile): MasteryForecast {
  const mastery = Object.fromEntries(MODEL_SKILLS.map(skill => [skill, bktMastery(profile, skill)])) as Record<Skill, number>
  const values = MODEL_SKILLS.map(skill => mastery[skill])
  const cluster = infer(profile).cluster
  return {
    cluster,
    daysToNextRank: daysUntil(values, 0.8) ?? 3650,
    daysToJlptReady: daysUntil(values, 0.8, true) ?? 3650,
    whatIfDaily: simulate(values, 30, true),
    whatIfAlternateDays: simulate(values, 30, false),
    mastery,
  }
}

