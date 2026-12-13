// "Tell Boo about the trip…" on the care sheet (COMPONENTS §52): the owner types or says what the sitter needs, Boo
// sorts it into the days away, the routine and the packing list, and the owner checks every line ("Looks right")
// before anything is saved. Boo only sorts what was said; meds and doses come from the pet's own records.

import { useEffect, useRef, useState } from 'react'
import { BooCharacter } from '../components/BooCharacter'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { PackingItemForm } from '../components/PackingItemForm'
import { RoutineItemForm } from '../components/RoutineItemForm'
import { TripAskField, TripAskForm } from '../components/TripAsk'
import { TripReview, type TripReviewGroup } from '../components/TripReview'
import type { Pet, RoutineItem } from '../data/types'
import { newId, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { tripFromWords, type TripFind } from '../lib/booClient'
import { BOO_ERRORS, BooPaperError } from '../lib/booErrors'
import { MAX_DAYS, stayLabel } from '../lib/careSheet'
import { addDays, daysBetween } from '../lib/dates'
import { whenLabel } from '../lib/routine'
import { canListen, listen } from '../lib/speech'
import { useSpeechLanguage } from '../lib/useSpeechLanguage'
import { DatesForm } from './DatesForm'

const ASK = 'Tell Boo about the trip…'

type Found = { stay?: { from: string; to: string }; routine: RoutineItem[]; things: { id: string; title: string }[] }

/** `start`: words already told to Boo on another screen; they are read as soon as they arrive. `onStarted` is called
 *  when that reading is over (saved, put off, or nothing found), so the next pet's can begin. */
export function CareSheetBoo({ pet, onStay, start, onStarted }: { pet: Pet; onStay: (stay: { from: string; to: string }) => void; start?: string; onStarted?: () => void }) {
  const { settings, updateSettings, updatePet } = useApp()
  const showToast = useUi((s) => s.showToast)
  const [step, setStep] = useState<'ask' | 'consent' | 'review'>()
  const [text, setText] = useState(start ?? '')
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState<Found>()
  const [off, setOff] = useState<string[]>([])
  /** A line of the review opened to be changed: 'stay', or a routine item's or a thing's id. */
  const [editing, setEditing] = useState<string>()
  /** Words handed over from Boo's own sheet (`start`): not read yet, being read, or dealt with. */
  const started = useRef<'reading' | 'done'>(undefined)

  // Talk: what is heard is added after what was already typed
  const rec = useRef<{ stop: () => void } | null>(null)
  const [listening, setListening] = useState(false)
  const stop = () => {
    rec.current?.stop()
    rec.current = null
    setListening(false)
  }
  useEffect(() => () => rec.current?.stop(), [])
  const { language, languages, setLanguage } = useSpeechLanguage()
  const talk = (lang = language) => {
    if (listening) return stop()
    hear(lang)
  }
  const hear = (lang: string) => {
    const before = text.trim()
    setListening(true)
    rec.current = listen(
      {
        onText: (heard) => setText([before, heard].filter(Boolean).join(' ')),
        onNothing: stop,
        onDenied: () => {
          stop()
          showToast(BOO_ERRORS['mic-off'].message)
        },
        onUnavailable: stop,
      },
      [pet.name],
      lang,
    )
  }
  /** Another language: remembered, and the mic (if it is on) starts again in it, keeping what was heard. */
  const pickLanguage = (lang: string) => {
    setLanguage(lang)
    if (!listening) return
    rec.current?.stop()
    hear(lang)
  }

  const close = () => {
    stop()
    setStep(undefined)
    setEditing(undefined)
    setBusy(false)
    // The words from Boo's own sheet are dealt with: on to the next pet, if there is one
    if (started.current === 'reading') {
      started.current = 'done'
      onStarted?.()
    }
  }

  /** `consented`: just said yes (Settings in this render still says no). */
  const send = async (consented = settings.booConsent, words = text) => {
    stop()
    if (!consented) return setStep('consent')
    setStep('ask')
    setBusy(true)
    try {
      const trip = await tripFromWords(words, pet)
      const next = tidy(trip, pet)
      if (!next.stay && !next.routine.length && !next.things.length) {
        showToast('I didn’t catch anything for the care sheet. Try again.')
        if (started.current === 'reading') close()
      }
      else {
        setFound(next)
        setOff([])
        setStep('review')
      }
    } catch (e) {
      showToast(e instanceof BooPaperError && e.kind === 'offline' ? 'You’re offline. Try again when you’re back.' : e instanceof BooPaperError && e.kind === 'limit' ? 'That’s all I can read today. Add them by hand.' : 'Boo couldn’t read that. Try again.')
    } finally {
      setBusy(false)
    }
  }

  // Words from Boo's own sheet: read them once, right away
  useEffect(() => {
    if (!start || started.current) return
    started.current = 'reading'
    setText(start)
    void send(settings.booConsent, start)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the words arrive
  }, [start])

  const accept = () => {
    if (!found) return
    const keep = (key: string) => !off.includes(key)
    const routine = found.routine.filter((r) => keep(r.id))
    const things = found.things.filter((t) => keep(t.id))
    // The pet as it is now, not as it was when the sheet opened
    const now = useApp.getState().pets.find((p) => p.id === pet.id) ?? pet
    updatePet(pet.id, { routine: [...(now.routine ?? []), ...routine], packing: [...(now.packing ?? []), ...things] })
    if (found.stay && keep('stay')) onStay(found.stay)
    setText('')
    setFound(undefined)
    close()
    showToast(`Added to ${pet.name}’s care sheet`)
  }

  // Changing a line of the review: nothing is saved until "Looks right"
  const change = (next: Partial<Found>) => {
    setFound((f) => f && { ...f, ...next })
    setEditing(undefined)
  }
  const editItem = found?.routine.find((r) => r.id === editing)
  const editThing = found?.things.find((t) => t.id === editing)

  const groups: TripReviewGroup[] = found
    ? [
        { title: 'Dates away', rows: found.stay ? [{ key: 'stay', title: stayLabel(found.stay.from, found.stay.to), keep: !off.includes('stay') }] : [] },
        { title: 'Routine', rows: found.routine.map((r) => ({ key: r.id, when: whenLabel(r) || undefined, title: r.title, detail: r.detail, keep: !off.includes(r.id) })) },
        { title: 'Packing list', rows: found.things.map((t) => ({ key: t.id, title: t.title, keep: !off.includes(t.id) })) },
      ]
    : []

  return (
    <>
      <TripAskField placeholder={ASK} onClick={() => setStep('ask')} />
      <BottomSheet open={!!step} onClose={editing ? () => setEditing(undefined) : close} label={editing ? 'Change this line' : step === 'consent' ? 'AI consent' : step === 'review' ? `Care sheet for ${pet.name}` : 'Tell Boo about the trip'}>
        {step === 'consent' ? (
          // The same one-time question as in the Boo sheet (Figma 6j)
          <div className="flex flex-col gap-24 pb-24">
            <div className="flex items-center gap-12">
              <BooCharacter look="mini" size={56} />
              <p className="min-w-0 flex-1 text-body text-text-primary">Boo sends your photo or words to an AI service to read them. Nothing is kept after that.</p>
            </div>
            <div className="flex flex-col gap-8">
              <Button
                full
                onClick={async () => {
                  updateSettings({ booConsent: true })
                  await send(true)
                }}
              >
                Continue
              </Button>
              <Button full variant="ghost" onClick={close}>
                Not now
              </Button>
            </div>
          </div>
        ) : step === 'review' && found && editing === 'stay' ? (
          <DatesForm stay={found.stay} onSave={(stay) => change({ stay })} />
        ) : step === 'review' && found && editItem ? (
          <RoutineItemForm
            key={editItem.id}
            item={editItem}
            isNew={false}
            onSave={(item) => change({ routine: found.routine.map((r) => (r.id === item.id ? item : r)) })}
            onDelete={() => change({ routine: found.routine.filter((r) => r.id !== editItem.id) })}
          />
        ) : step === 'review' && found && editThing ? (
          <PackingItemForm
            key={editThing.id}
            title={editThing.title}
            isNew={false}
            onSave={(title) => change({ things: found.things.map((t) => (t.id === editThing.id ? { ...t, title } : t)) })}
            onDelete={() => change({ things: found.things.filter((t) => t.id !== editThing.id) })}
          />
        ) : step === 'review' && found ? (
          <TripReview petName={pet.name} groups={groups} onToggle={(key) => setOff((o) => (o.includes(key) ? o.filter((k) => k !== key) : [...o, key]))} onEdit={setEditing} onAccept={accept} onCancel={close} />
        ) : (
          step && (
            <TripAskForm
              label="Tell Boo about the trip"
              placeholder="We’re away Dec 14 to 21. Breakfast at 7:30, one cup of kibble. Bring his bed and leash."
              value={text}
              onChange={setText}
              onSend={() => send()}
              busy={busy}
              listening={listening}
              onTalk={canListen() ? () => talk() : undefined}
              languages={languages}
              language={language}
              onLanguage={pickLanguage}
            />
          )
        )}
      </BottomSheet>
    </>
  )
}

/** What Boo found, ready to save: a stay no longer than the sheet covers, and nothing the pet already has. */
function tidy(trip: TripFind, pet: Pet): Found {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const stay = trip.stay && { from: trip.stay.from, to: daysBetween(trip.stay.from, trip.stay.to) >= MAX_DAYS ? addDays(trip.stay.from, MAX_DAYS - 1) : trip.stay.to }
  const routine = trip.routine
    .filter((r) => !(pet.routine ?? []).some((x) => same(x.title, r.title) && (x.time ?? '') === (r.time ?? '')))
    // Every other day counts from a day: the first day away, when Boo was told it
    .map((r) => ({ id: newId('rt'), ...r, ...(r.often === 'other' && { next: stay?.from }) }))
    .filter((r) => r.often !== 'other' || r.next)
  const things = trip.things.filter((t, i, all) => !(pet.packing ?? []).some((x) => !x.off && same(x.title, t)) && all.findIndex((x) => same(x, t)) === i).map((title) => ({ id: newId('pk'), title }))
  return { stay, routine, things }
}
