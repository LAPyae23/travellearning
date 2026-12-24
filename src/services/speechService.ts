import type { Lang } from './storageService'
export const locales = {
  ja: 'ja-JP',
  en: 'en-US',
  ko: 'ko-KR',
  zh: 'zh-CN',
  fr: 'fr-FR',
  es: 'es-ES',
}
export function speak(text: string, lang: Lang) {
  if (!window.speechSynthesis) return false
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = locales[lang]
  speechSynthesis.speak(u)
  return true
}
type Mic = {
  lang: string
  start(): void
  abort(): void
  onerror: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
}
export function listen(
  lang: Lang,
  result: (text: string) => void,
  fallback: () => void,
) {
  const w = window as Window & {
    SpeechRecognition?: new () => Mic
    webkitSpeechRecognition?: new () => Mic
  }
  const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
  if (!Recognition) {
    fallback()
    return
  }
  const mic = new Recognition()
  mic.lang = locales[lang]
  mic.onerror = fallback
  mic.onresult = (e) => result(e.results[0][0].transcript)
  try {
    mic.start()
  } catch {
    fallback()
  }
  return () => mic.abort()
}
