// The language the owner talks to Boo in (COMPONENTS §63): kept in Settings, English until they pick another.

import { useEffect, useState } from 'react'
import { useApp } from '../data/useApp'
import { DEFAULT_LANGUAGE, speechLanguages, type SpeechLanguage } from './speech'

export function useSpeechLanguage() {
  const language = useApp((s) => s.settings.speechLanguage) ?? DEFAULT_LANGUAGE
  const updateSettings = useApp((s) => s.updateSettings)
  const [languages, setLanguages] = useState<SpeechLanguage[]>([])
  useEffect(() => {
    let on = true
    void speechLanguages().then((l) => on && setLanguages(l))
    return () => {
      on = false
    }
  }, [])
  return { language, languages, setLanguage: (speechLanguage: string) => updateSettings({ speechLanguage }) }
}
