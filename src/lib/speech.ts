// Talk: turns what you say into text. On the iPhone it uses Apple's speech recognition (on the phone itself when
// it can, so the voice stays there; otherwise the way keyboard dictation does). In a browser it uses the Web Speech
// API where there is one. Either way it listens until stop(), through pauses: when a session ends on its own
// (a pause, a time limit), a new one starts and keeps what was already said in front of it. The recogniser also
// starts its text afresh after a pause inside one session (a finished sentence, then the next one from nothing):
// `pieces` keeps the finished ones in front, so nothing said is lost.
// The language is the owner's choice (COMPONENTS §63): Apple's recogniser hears one language at a time.

import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { SpeechRecognition } from '@capgo/capacitor-speech-recognition'

export type ListenEvents = {
  /** Everything heard so far */
  onText: (text: string) => void
  /** A long silence before anything was said */
  onNothing: () => void
  /** Microphone or speech recognition access is off (iPhone Settings) */
  onDenied: () => void
  /** This device or browser can't listen */
  onUnavailable: () => void
}

export const DEFAULT_LANGUAGE = 'en-US'
const native = () => Capacitor.isNativePlatform()

/** A language Talk can hear: its locale ("ru-RU"), its own name ("Русский") and a short code for the button ("RU"). */
export type SpeechLanguage = { value: string; label: string; code: string }

// --- Putting the pieces together ---

const words = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean)

/** Whether `next` is the recogniser starting afresh (a new sentence after a pause) rather than `prev` growing or
 *  being corrected. A correction keeps its length and usually its first word; a fresh start is short. */
export function startsAfresh(prev: string, next: string): boolean {
  const a = words(prev)
  const b = words(next)
  if (!a.length || !b.length) return false
  if (a.length >= 4 && b.length * 2 < a.length) return true
  if (a[0] === b[0]) return false
  return b.length < a.length || (b.length === a.length && /[.?!…]$/.test(prev.trim()))
}

/** Everything heard, from what the recogniser reports: `hear` takes its latest text, `rest` closes a session. */
export function pieces() {
  let kept = '' // finished: earlier sessions and earlier sentences
  let current = '' // still being heard
  const text = () => [kept, current].filter(Boolean).join(' ').trim()
  return {
    text,
    hear(said: string) {
      if (startsAfresh(current, said)) kept = text()
      current = said
      return text()
    },
    rest() {
      kept = text()
      current = ''
    },
  }
}

/** Whether Talk can work here at all (the iPhone app, or a browser with speech recognition). */
export const canListen = () => native() || Boolean(webRecognition())

/** Starts listening. `hints` are words to expect, such as the pets' names. Returns stop(). */
export function listen(events: ListenEvents, hints: string[] = [], language = DEFAULT_LANGUAGE): { stop: () => void } {
  return native() ? listenNative(events, hints, language) : listenWeb(events, language)
}

// --- Languages ---

// A browser can't say which languages it hears: a short list to try things with
const WEB_LANGUAGES = ['en-US', 'es-US', 'fr-FR', 'de-DE', 'pt-BR', 'ru-RU', 'uk-UA', 'zh-CN', 'ja-JP', 'ko-KR']

const languageOf = (locale: string) => locale.split('-')[0].toLowerCase()

/** One entry per language from the recogniser's locales: the phone's own region when there is one ("es-US" in the
 *  US), else the language's home ("ru-RU"). Chinese keeps its regions apart. The phone's languages come first. */
export function languageList(locales: string[], preferred: readonly string[] = navigator.languages ?? []): SpeechLanguage[] {
  const all = [...new Set(locales.map((l) => l.replace(/_/g, '-')))]
  const region = preferred.map((l) => l.split('-')[1]).find(Boolean)?.toUpperCase()
  const home = (lang: string) => {
    try {
      return new Intl.Locale(lang).maximize().region
    } catch {
      return undefined
    }
  }
  const byLanguage = new Map<string, string>()
  for (const locale of all) {
    const lang = languageOf(locale)
    const key = lang === 'zh' || lang === 'yue' ? locale : lang
    const has = byLanguage.get(key)
    const score = (l: string) => (preferred.includes(l) ? 3 : l.endsWith(`-${region}`) ? 2 : l.endsWith(`-${home(lang)}`) ? 1 : 0)
    if (!has || score(locale) > score(has)) byLanguage.set(key, locale)
  }
  const name = (locale: string, whole: boolean) => {
    try {
      const n = new Intl.DisplayNames([locale], { type: 'language' }).of(whole ? locale : languageOf(locale)) ?? locale
      return n[0].toUpperCase() + n.slice(1)
    } catch {
      return locale
    }
  }
  const first = (l: SpeechLanguage) => {
    const i = preferred.findIndex((p) => languageOf(p) === languageOf(l.value))
    return i < 0 ? preferred.length : i
  }
  return [...byLanguage.entries()]
    .map(([key, value]) => ({ value, label: name(value, key === value), code: languageOf(value).toUpperCase() }))
    .sort((a, b) => first(a) - first(b) || a.label.localeCompare(b.label))
}

let known: Promise<SpeechLanguage[]> | undefined

/** The languages Talk can hear on this phone (asked once). */
export function speechLanguages(): Promise<SpeechLanguage[]> {
  known ??= (native() ? SpeechRecognition.getSupportedLanguages().then((r) => r.languages) : Promise.resolve(WEB_LANGUAGES))
    .catch(() => [DEFAULT_LANGUAGE])
    .then((locales) => languageList(locales.length ? locales : [DEFAULT_LANGUAGE]))
  return known
}

// --- iPhone ---

function listenNative(events: ListenEvents, hints: string[], language: string) {
  let stopped = false
  const heard = pieces()
  let heardThisSession = false
  let quietSessions = 0
  let onDevice = false
  const handles: Promise<PluginListenerHandle>[] = []
  const end = (then: () => void) => {
    if (stopped) return
    stopped = true
    void SpeechRecognition.stop().catch(() => {})
    then()
  }

  const start = async (attempt = 0): Promise<void> => {
    if (stopped) return
    heardThisSession = false
    try {
      await SpeechRecognition.start({
        language,
        partialResults: true,
        contextualStrings: hints,
        // The newer on-device recogniser (iOS 26+), with the keyboard dictation model
        ...(onDevice && { useOnDeviceRecognition: true, iosTranscriber: 'dictation' as const }),
      })
    } catch {
      // The last session may still be closing: try again a moment later, then give up
      if (attempt < 3) setTimeout(() => void start(attempt + 1), 400)
      else end(events.onUnavailable)
    }
  }

  void (async () => {
    const { speechRecognition } = await SpeechRecognition.requestPermissions().catch(() => ({ speechRecognition: 'denied' as const }))
    if (stopped) return
    if (speechRecognition !== 'granted') return end(events.onDenied)
    const { available } = await SpeechRecognition.available().catch(() => ({ available: false }))
    if (!available) return end(events.onUnavailable)
    onDevice = (await SpeechRecognition.isOnDeviceRecognitionAvailable({ language }).catch(() => ({ available: false }))).available
    if (stopped) return

    handles.push(
      SpeechRecognition.addListener('partialResults', (e) => {
        const said = e.matches?.[0]?.trim()
        if (stopped || !said) return
        heardThisSession = true
        quietSessions = 0
        events.onText(heard.hear(said))
      }),
      SpeechRecognition.addListener('listeningState', (e) => {
        if (stopped || (e.state ?? e.status) !== 'stopped') return
        heard.rest()
        if (!heardThisSession) {
          // The newer recogniser sometimes ends without a word on some phones: switch to the classic one
          if (onDevice) onDevice = false
          else quietSessions++
        }
        // Two quiet sessions and nothing said yet → "I didn't catch that"
        if (!heard.text() && quietSessions >= 2) return end(events.onNothing)
        setTimeout(() => void start(), 250)
      }),
      SpeechRecognition.addListener('error', (e) => {
        if (stopped) return
        if (e.code === 'MICROPHONE_PERMISSION_DENIED') end(events.onDenied)
        else if (e.code === 'RECOGNIZER_UNAVAILABLE' || e.code === 'UNSUPPORTED_LOCALE') end(events.onUnavailable)
        // Anything else ends the session; "listeningState: stopped" starts the next one
      }),
    )
    await Promise.all(handles)
    await start()
  })()

  return {
    stop: () => {
      if (!stopped) {
        stopped = true
        void SpeechRecognition.stop().catch(() => {})
      }
      for (const h of handles) void h.then((x) => x.remove())
    },
  }
}

// --- Browser ---

function listenWeb(events: ListenEvents, language: string) {
  const Rec = webRecognition()
  if (!Rec) {
    events.onUnavailable()
    return { stop: () => {} }
  }
  let stopped = false
  let kept = ''
  let current = ''
  const rec = new Rec()
  rec.lang = language
  rec.interimResults = true
  rec.continuous = true
  rec.onresult = (e) => {
    current = Array.from(e.results).map((r) => r[0].transcript).join(' ')
    events.onText([kept, current].filter(Boolean).join(' ').trim())
  }
  rec.onerror = (e) => {
    if (stopped || e?.error === 'aborted') return
    // A long silence before anything was said → Boo says so; after something was said, just listen on
    if (e?.error === 'no-speech') {
      if (!kept && !current) {
        stopped = true
        events.onNothing()
      }
      return
    }
    // Anything else (microphone blocked, no speech service) means this browser can't listen
    stopped = true
    events.onUnavailable()
  }
  rec.onend = () => {
    if (stopped) return
    kept = [kept, current].filter(Boolean).join(' ').trim()
    current = ''
    try {
      rec.start()
    } catch {
      // Already listening again
    }
  }
  rec.start()
  return {
    stop: () => {
      stopped = true
      rec.stop()
    },
  }
}

function webRecognition() {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => WebRec) | undefined
}

type WebRec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: (e?: { error?: string }) => void
  onend: () => void
  start: () => void
  stop: () => void
}
