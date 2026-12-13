// Boo: a bottom sheet over the current screen (not a chat). Talk · Snap a paper · Type → toast, review card or answer.
// Boo itself is lib/booClient.ts (the server function); lib/boo.ts holds the sample paper and the stand-in Boo.

import { createContext, useContext, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Capacitor } from '@capacitor/core'
import { newId, petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { SPECIES, type Pet, type PetRecord, type Repeat, type RoutineOften, type Species, type Vaccine } from '../data/types'
import { PhotoStyleChoice, type PhotoStyle } from './PhotoStyleChoice'
import { openLibrary } from '../lib/library'
import { answersLine, howOften, samplePaper, type BooResult, type PaperMed, type ParsedPaper } from '../lib/boo'
import { readPaper, understand, understandAll } from '../lib/booClient'
import { canListen, listen } from '../lib/speech'
import { useSpeechLanguage } from '../lib/useSpeechLanguage'
import { BOO_ERRORS, BooPaperError, type BooErrorCase } from '../lib/booErrors'
import { askPermission, openAppSettings, spanLabel, syncReminders } from '../lib/reminders'
import { addDays, ageShort, formatDay, nowTime, today } from '../lib/dates'
import { parseUsd } from '../lib/money'
import { keepPaper, paperFileName } from '../lib/papers'
import { petPhoto } from '../lib/photo'
import { carePresets, speciesLabel } from '../lib/species'
import { convertWeight, weightUnits } from '../lib/weight'
import { REPEATS } from '../lib/tasks'
import { shortVaccine } from '../lib/vaccines'
import { courseTimes, oftenText, planDoses } from '../lib/meds'
import { OFTEN, oftenSet } from '../lib/routine'
import { WeekdayPicker } from './WeekdayPicker'
import { BottomSheet } from './BottomSheet'
import { BooCharacter, type BooPose } from './BooCharacter'
import { BooError } from './BooError'
import { Button } from './Button'
import { Card } from './Card'
import { LanguagePick } from './LanguagePick'
import { Icon } from './Icon'
import { IconButton } from './IconButton'
import { ListRow } from './ListRow'
import { PetAvatar } from './PetAvatar'
import { AnswerChips } from './RecordSheet'
import { TextField } from './TextField'
import { Chip } from './ui'

type Step =
  | { name: 'menu' }
  | { name: 'type' }
  | { name: 'consent'; then: () => void }
  | { name: 'snap' }
  | { name: 'talk' }
  | { name: 'reading' }
  | { name: 'paper'; paper: ParsedPaper }
  | { name: 'claim'; petId: string; petName: string; insurer: string; what: string; then: Step }
  | { name: 'remind'; documents: { petId: string; documentId: string }[]; petId: string; petName: string }
  | { name: 'notifications-off'; petId: string; petName: string }
  | { name: 'photo'; petId: string; petName: string; plain?: string; sticker?: string; style?: PhotoStyle }
  | { name: 'thinking' }
  | { name: 'new-pet'; found: Extract<BooResult, { kind: 'new-pet' }> }
  | { name: 'result'; result: BooResult; phrase: string }
  | { name: 'hand' }
  | { name: 'hand-form'; what: HandKind }
  | { name: 'error'; kind: BooErrorCase; input?: 'paper' | 'voice'; retry?: () => void }

/** Several things said at once (COMPONENTS §54): the review cards come one after another. `done` moves on to the
 *  next thing (or closes Boo after the last), `label` is "1 of 2", `more` says whether anything is left. */
const BooQueue = createContext<{ done: () => void; label: string; more: boolean } | null>(null)
/** What a card calls when it is finished: the next thing in the queue, or closing Boo. */
function useDone() {
  const close = useUi((s) => s.closeBoo)
  return useContext(BooQueue)?.done ?? close
}

export function BooSheet() {
  const { booOpen, booSession, closeBoo, openBoo, paperWaiting, setPaperWaiting } = useUi()
  // A paper picked while offline is read as soon as the phone is back online (PRODUCT.md "When something goes wrong")
  useEffect(() => {
    if (!paperWaiting) return
    const read = () => {
      setPaperWaiting(false)
      openBoo('reading')
    }
    window.addEventListener('online', read)
    return () => window.removeEventListener('online', read)
  }, [paperWaiting, setPaperWaiting, openBoo])
  return (
    <BottomSheet open={booOpen} onClose={closeBoo} label="Boo">
      <div className="pb-16">
        <BooFlow key={booSession} />
      </div>
    </BottomSheet>
  )
}

/** One opening of the sheet. A new key on every opening starts it fresh. */
function BooFlow() {
  const { booStart, booText, booHand } = useUi()
  const [step, setStep] = useState<Step>(booStart === 'send' ? { name: 'thinking' } : booStart === 'hand' && booHand ? { name: 'hand-form', what: booHand.what } : ({ name: booStart } as Step))
  const [text, setText] = useState(booText)
  return <StepView step={step} setStep={setStep} text={text} setText={setText} sendNow={booStart === 'send'} />
}

function StepView({ step, setStep, text, setText, sendNow }: { step: Step; setStep: (s: Step) => void; text: string; setText: (t: string) => void; sendNow?: boolean }) {
  const app = useApp()
  const { closeBoo, showToast, setPaperWaiting } = useUi()
  const navigate = useNavigate()

  /** Boo asks once before sending anything to the AI service. */
  const withConsent = (action: () => void) => {
    if (app.settings.booConsent) action()
    else setStep({ name: 'consent', then: action })
  }

  const startReading = (file?: File) =>
    withConsent(() => {
      useUi.getState().setPaperFile(file)
      if (!navigator.onLine) {
        setPaperWaiting(true)
        setStep({ name: 'error', kind: 'offline' })
      } else setStep({ name: 'reading' })
    })

  // Reading runs while the step is on screen; a paper Boo can't use shows its error (blurry, not a vet paper, offline)
  const reading = step.name === 'reading'
  useEffect(() => {
    if (!reading) return
    let live = true
    const file = useUi.getState().paperFile
    ;(file ? readPaper(file) : samplePaper())
      .then((paper) => live && setStep({ name: 'paper', paper }))
      .catch((e: unknown) => {
        if (!live) return
        if (e instanceof BooPaperError) {
          if (e.kind === 'offline') setPaperWaiting(true)
          setStep({ name: 'error', kind: e.kind, retry: () => setStep({ name: 'reading' }) })
        } else setStep({ name: 'error', kind: 'not-paper' })
      })
    return () => {
      live = false
    }
  }, [reading, setStep, setPaperWaiting])

  // The way without the AI: with a pet in the app, the by-hand forms; before the first pet, Add your pet
  const addByHand = () => {
    if (app.pets.length) return setStep({ name: 'hand' })
    closeBoo()
    navigate('/pets/new')
  }

  // Short memory: the phrase before this one, only while this sheet is open (nothing is stored)
  const lastSaid = useRef<string>(undefined)
  // Several things said at once: the first is handled now, the others wait here as phrases of their own
  const queue = useRef<{ parts: string[]; at: number }>(undefined)
  /** A card is finished: on to the next thing, or close Boo after the last. */
  const done = () => {
    const q = queue.current
    if (q && q.at < q.parts.length) send(q.parts[q.at++], true)
    else {
      queue.current = undefined
      closeBoo()
    }
  }
  const queued = () => {
    const q = queue.current
    return q ? { done, label: `${q.at + 1} of ${q.parts.length + 1}`, more: q.at < q.parts.length } : null
  }

  /** `next`: a thing from the queue, or the same thing again with its pet picked (the queue stays as it is). */
  const send = (phrase: string, next = false) => {
    if (!phrase.trim()) return
    if (!next) queue.current = undefined
    withConsent(async () => {
      setStep({ name: 'thinking' })
      let result: BooResult
      try {
        // The records as they are now: what the thing before this one saved is already there
        if (next) result = await understand(phrase, useApp.getState())
        else {
          // What was said just before, while Boo stays open: "and Cleo?" follows "what meds is Milo on?" (§57)
          const all = await understandAll(phrase, useApp.getState(), lastSaid.current)
          lastSaid.current = phrase
          result = all.result
          if (all.more.length) queue.current = { parts: all.more, at: 0 }
          // Each card shows the part of the phrase it is about
          phrase = all.said
        }
      } catch (e) {
        return setStep({ name: 'error', kind: e instanceof BooPaperError ? e.kind : 'failed', input: 'voice', retry: () => send(phrase, next) })
      }
      if (result.kind === 'weight' || result.kind === 'record') saveSimple(result, phrase)
      else if (result.kind === 'trip') {
        // A trip: the care sheet of that pet opens and Boo reads the same words there (COMPONENTS §55)
        queue.current = undefined
        setText('')
        closeBoo()
        navigate(`/share?set=sitter&pet=${result.petId}`, { state: { set: 'sitter', step: 3, chosen: result.petIds, trip: { petIds: result.petIds.length ? result.petIds : [result.petId], text: phrase } } })
      } else if (result.kind === 'new-pet') setStep({ name: 'new-pet', found: result })
      else setStep({ name: 'result', result, phrase })
    })
  }

  /** "Both" (Figma 8b): Boo files the same phrase for each pet. Simple records are saved for each; a course of meds
   *  gets one review card with both pets. */
  const sendFor = async (petIds: string[], phrase: string, shown: string) => {
    setStep({ name: 'thinking' })
    const named = petIds.map((id) => petById(app.pets, id)!).filter(Boolean)
    let results: BooResult[]
    try {
      results = await Promise.all(named.map((p) => understand(`${p.name} ${phrase}`, app)))
    } catch (e) {
      return setStep({ name: 'error', kind: e instanceof BooPaperError ? e.kind : 'failed', input: 'voice', retry: () => void sendFor(petIds, phrase, shown) })
    }
    if (results.every((x) => x.kind === 'record')) {
      const ids = results.map((x) => {
        const id = newId('rec')
        if (x.kind === 'record') app.addRecord({ id, petId: x.petId, type: x.type, date: today(), time: nowTime(), title: x.title, said: shown })
        return id
      })
      showToast(`Saved to ${named.map((p) => p.name).join(' & ')}’s notes`, () => ids.forEach((id) => app.removeRecord(id)))
      closeBoo()
      return
    }
    const first = results[0]
    if (first.kind === 'meds') setStep({ name: 'result', result: { ...first, petIds }, phrase: shown })
    else setStep({ name: 'result', result: first, phrase: shown })
  }

  // Opened with text to read (Welcome, typed in place): read it once, right away
  const sentOnce = useRef(false)
  useEffect(() => {
    if (!sendNow || sentOnce.current) return
    sentOnce.current = true
    send(text)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on opening
  }, [])

  /** Simple records are saved right away, with "Saved · Undo". */
  const saveSimple = (result: Extract<BooResult, { kind: 'weight' | 'record' }>, said: string) => {
    const pet = petById(app.pets, result.petId)!
    const id = newId('rec')
    if (result.kind === 'weight') {
      const last = app.records.filter((r) => r.petId === pet.id && r.type === 'weight').sort((a, b) => b.date.localeCompare(a.date))[0]
      const value = convertWeight(result.value, result.unit, pet.weightUnit)
      app.addRecord({ id, petId: pet.id, type: 'weight', date: today(), time: nowTime(), title: 'Weight', value, said })
      const diff = last?.value !== undefined ? Math.round((value - last.value) * 10) / 10 : undefined
      const change = diff === undefined ? '' : diff === 0 ? ' · same as last time' : ` · ${diff > 0 ? '+' : '−'}${Math.abs(diff)} ${pet.weightUnit} since ${formatDay(last.date)}`
      showToast(`Saved · ${pet.name}, ${value} ${pet.weightUnit}${change}`, () => app.removeRecord(id))
    } else {
      app.addRecord({ id, petId: pet.id, type: result.type, date: today(), time: nowTime(), title: result.title, said })
      showToast(`Saved to ${pet.name}’s notes`, () => app.removeRecord(id))
    }
    navigator.vibrate?.(10)
    setText('')
    done()
  }

  switch (step.name) {
    case 'menu':
      return (
        <div className="flex flex-col gap-16">
          <BooHeader />
          {/* Figma "8 · Boo sheet": three tiles, Talk first and highlighted */}
          <div className="grid grid-cols-3 gap-12">
            <BigAction icon="mic" label="Talk" main onClick={() => setStep({ name: 'talk' })} />
            <BigAction icon="camera" label="Snap" onClick={() => setStep({ name: 'snap' })} />
            <BigAction icon="keyboard" label="Type" onClick={() => setStep({ name: 'type' })} />
          </div>
          {/* With pets: things to ask about them (§57); before the first pet, the general examples */}
          <p className="text-caption text-text-secondary">{app.pets.length ? `Try: “What’s due this week?” · “What meds is ${app.pets[0].name} on?”` : 'Try: “Cleo weighs 950 grams” · “When is Rocky’s rabies due?”'}</p>
          {app.pets.length > 0 && (
            <Button variant="ghost" onClick={() => setStep({ name: 'hand' })} className="-my-8 self-center !text-accent-on-subtle">
              Add by hand
            </Button>
          )}
        </div>
      )

    case 'hand':
      // The way without the AI: pick what to add, then a short form
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title="Add by hand" />
          <Card variant="list" className="overflow-hidden">
            {HAND_KINDS.map((k) => (
              <ListRow key={k.what} icon={k.icon} iconTone="soft" title={k.label} trailing="chevron" onClick={() => setStep({ name: 'hand-form', what: k.what })} />
            ))}
          </Card>
        </div>
      )

    case 'hand-form':
      return <HandForm what={step.what} />

    case 'type':
      return (
        <div className="flex flex-col gap-16">
          <BooHeader />
          {/* Figma "8a · Typing": a grey capsule with the send button */}
          <form
            className="flex min-h-control-56 items-center gap-8 rounded-full bg-surface-subtle py-8 pr-8 pl-16 focus-within:ring-2 focus-within:ring-text-primary"
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
          >
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tell Boo anything…"
              aria-label="Type to Boo"
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-text-secondary"
            />
            <IconButton type="submit" variant="primary" icon="arrow-up" label="Send" disabled={!text.trim()} className="-m-2" />
          </form>
        </div>
      )

    case 'consent':
      return (
        // Figma 6j "AI consent": the mini Boo and one sentence, Continue / Not now. Asked once.
        <div className="flex flex-col gap-24">
          <div className="flex items-center gap-12">
            <BooCharacter look="mini" size={56} />
            <p className="min-w-0 flex-1 text-body text-text-primary">Boo sends your photo or words to an AI service to read them. Nothing is kept after that.</p>
          </div>
          <div className="flex flex-col gap-8">
            <Button
              full
              onClick={() => {
                app.updateSettings({ booConsent: true })
                step.then()
              }}
            >
              Continue
            </Button>
            <Button full variant="ghost" onClick={closeBoo}>
              Not now
            </Button>
          </div>
        </div>
      )

    case 'new-pet':
      return (
        <NewPetReview
          found={step.found}
          onConfirm={(pet) => {
            navigator.vibrate?.(10)
            app.addPet(pet)
            setStep({ name: 'photo', petId: pet.id, petName: pet.name })
          }}
        />
      )

    case 'snap':
      // Figma 6a "Pick a source": Boo and the title, then a card per source
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title="Snap a vet paper" />
          <div className="flex flex-col gap-8">
            <FilePick icon="camera" label="Camera" accept="image/*" capture onPick={startReading} />
            <FilePick icon="image" label="Photo library" accept="image/*" library onPick={startReading} />
            <FilePick icon="file-text" label="PDF from Files" accept="application/pdf" onPick={startReading} />
          </div>
          <Button full variant="ghost" onClick={() => startReading()} className="!text-accent-on-subtle">
            No paper at hand? Try a sample one
          </Button>
        </div>
      )

    case 'talk':
      return <Talk onDone={(t) => (t ? send(t) : setStep({ name: 'menu' }))} onType={() => setStep({ name: 'type' })} onNotHeard={() => setStep({ name: 'error', kind: 'not-heard' })} onMicOff={() => setStep({ name: 'error', kind: 'mic-off' })} />

    case 'error': {
      const e = BOO_ERRORS[step.kind]
      const snap = () => setStep({ name: 'snap' })
      const actions: Record<BooErrorCase, [() => void, () => void]> = {
        blurry: [snap, snap],
        'not-paper': [snap, addByHand],
        // On the iPhone this opens the app's own page in iOS Settings
        'camera-off': [() => window.open('app-settings:'), snap],
        offline: [closeBoo, addByHand],
        'not-heard': [() => setStep({ name: 'talk' }), () => setStep({ name: 'type' })],
        'mic-off': [openAppSettings, () => setStep({ name: 'type' })],
        limit: [addByHand, closeBoo],
        failed: [step.retry ?? closeBoo, addByHand],
      }
      const [primary, secondary] = actions[step.kind]
      return <BooError input={step.input ?? e.input} message={e.message} primary={{ label: e.primary, onClick: primary }} secondary={{ label: e.secondary, onClick: secondary }} />
    }

    case 'reading':
      // Figma 6c: a paper being scanned and the review card it turns into
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title="Reading…" pose="reading" />
          <ReadingPicture />
        </div>
      )

    case 'thinking':
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title="Thinking…" pose="writing" />
        </div>
      )

    case 'paper':
      return (
        <PaperReview
          paper={step.paper}
          onConfirm={(saved, ahead) => {
            navigator.vibrate?.(10)
            // The photo question is for the first new pet (or the first pet); reminders only if a vaccine is still ahead
            const first = saved.find((x) => x.isNew) ?? saved[0]
            const next = { petId: first.petId, petName: first.petName }
            const after: Step = ahead ? { name: 'remind', documents: saved, ...next } : { name: 'photo', ...next }
            // An invoice for a pet with insurance: Boo offers a reminder to file the claim first
            const insured = useApp.getState().pets.find((p) => p.id === saved[0].petId)?.insurance
            if (step.paper.title === 'Invoice' && insured)
              setStep({ name: 'claim', petId: saved[0].petId, petName: saved[0].petName, insurer: insured.split(' · ')[0], what: ['Invoice', step.paper.amount].filter(Boolean).join(' '), then: after })
            else setStep(after)
          }}
        />
      )

    case 'claim':
      // Like the vaccine reminder question: one tap sets a reminder to file the claim, a week from now (the
      // insurer's own deadline isn't on the invoice, so Boo doesn't name one)
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title={`Remind you to file a claim with ${step.insurer}?`} pose="bell" />
          <div className="flex flex-col gap-8">
            <Button
              full
              size="large"
              onClick={() => {
                const id = newId('task')
                app.addTask({ id, petId: step.petId, kind: 'insurance', title: `File a claim · ${step.what}`, detail: step.insurer, date: addDays(today(), 7), remind: true })
                showToast(`File a claim added to ${step.petName}’s schedule`, () => app.removeTask(id))
                setStep(step.then)
              }}
            >
              Yes
            </Button>
            <Button full variant="ghost" onClick={() => setStep(step.then)}>
              Not now
            </Button>
          </div>
        </div>
      )

    case 'remind':
      // Figma 6e
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title={`Remind you ${spanLabel(app.settings.remindDaysBefore).replace(/^in /, '')} before each one?`} pose="bell" />
          <div className="flex flex-col gap-8">
            <Button
              full
              size="large"
              onClick={async () => {
                // The tasks are saved either way (they show in Schedule); only now does iOS ask for notifications
                step.documents.forEach((d) => app.remindVaccines(d.petId, d.documentId))
                const n = step.documents.reduce((sum, d) => sum + useApp.getState().vaccines.filter((v) => v.petId === d.petId && v.documentId === d.documentId && v.due && v.due >= today()).length, 0)
                const next = { petId: step.petId, petName: step.petName }
                try {
                  if ((await askPermission()) !== 'granted') return setStep({ name: 'notifications-off', ...next })
                  const s = useApp.getState()
                  await syncReminders(s.tasks, s.pets, s.settings)
                  showToast(`${n} reminder${n === 1 ? '' : 's'} set`)
                } catch {
                  showToast("Couldn't set reminders. They're still in your Schedule.")
                }
                setStep({ name: 'photo', ...next })
              }}
            >
              Yes
            </Button>
            <Button
              full
              variant="ghost"
              onClick={() => {
                // Still in Schedule and Today, just without a push
                step.documents.forEach((d) => app.remindVaccines(d.petId, d.documentId, false))
                setStep({ name: 'photo', petId: step.petId, petName: step.petName })
              }}
            >
              Not now
            </Button>
          </div>
        </div>
      )

    case 'notifications-off':
      // Permission denied: the app keeps working, the tasks are in Schedule; a way back to the iPhone Settings
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title="Notifications are off" pose="oops" />
          <p className="text-body-l text-text-primary">So I can't remind you. You can turn them on in Settings — your reminders are still in Schedule.</p>
          <div className="flex flex-col gap-8">
            <Button full size="large" onClick={openAppSettings}>
              Open Settings
            </Button>
            <Button full variant="ghost" onClick={() => setStep({ name: 'photo', petId: step.petId, petName: step.petName })}>
              Not now
            </Button>
          </div>
        </div>
      )

    case 'photo': {
      // Figma 6g
      const finish = () => {
        closeBoo()
        navigate('/')
      }
      const pet = petById(app.pets, step.petId)
      return (
        <div className="flex flex-col gap-16">
          <SheetHeader title={`Add a photo of ${step.petName}?`} />
          {step.sticker && step.plain && (
            <PhotoStyleChoice sticker={step.sticker} photo={step.plain} value={step.style ?? 'sticker'} onChange={(style) => setStep({ ...step, style })} />
          )}
          <div className="flex flex-col gap-8">
            {step.sticker && step.plain ? (
              <Button
                full
                size="large"
                onClick={() => {
                  app.updatePet(step.petId, { photo: step.style === 'photo' ? step.plain : step.sticker })
                  finish()
                }}
              >
                Done
              </Button>
            ) : pet?.photo ? (
              <Button full size="large" onClick={finish}>
                Done
              </Button>
            ) : (
              <PhotoPick
                onPick={async (file) => {
                  // With a cut-out, the owner picks Sticker or Photo first
                  const p = await petPhoto(file)
                  if (p.sticker) setStep({ ...step, plain: p.plain, sticker: p.sticker, style: p.clipped ? 'photo' : 'sticker' })
                  else {
                    app.updatePet(step.petId, { photo: p.plain })
                    finish()
                  }
                }}
              />
            )}
            <Button full variant="ghost" onClick={finish}>
              Later
            </Button>
          </div>
        </div>
      )
    }

    case 'result':
      return (
        <BooQueue.Provider value={queued()}>
          <ResultView
            result={step.result}
            phrase={step.phrase}
            onBack={() => setStep({ name: 'menu' })}
            onPick={(petIds) => {
              if (step.result.kind !== 'which-pet') return
              if (petIds.length === 1) send(`${petById(app.pets, petIds[0])?.name} ${step.result.text}`, true)
              else void sendFor(petIds, step.result.text, step.phrase)
            }}
          />
        </BooQueue.Provider>
      )
  }
}

/** Boo and the question on top of the sheet (Figma "Header"). No name: there are no accounts. */
function BooHeader() {
  const name = useApp((s) => s.settings.owner?.name)
  return (
    <div className="flex items-center gap-12">
      <BooCharacter size={56} />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="font-display text-title font-medium">{name ? `What’s up, ${name}?` : 'What’s up?'}</p>
        <p className="text-body-s text-text-secondary">Talk, snap a paper or type — I’ll file it.</p>
      </div>
    </div>
  )
}

/** A big tile: an icon in a circle over a label. `main` is the highlighted one (Talk). */
function BigAction({ icon, label, main, onClick }: { icon: 'mic' | 'camera' | 'keyboard'; label: string; main?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press flex h-[112px] flex-col items-center justify-center gap-12 rounded-24 px-8 py-16 text-body font-medium ${
        main ? 'bg-accent-primary-subtle text-accent-on-subtle ring-2 ring-accent-primary ring-inset' : 'shadow-card bg-surface-card text-text-primary ring-1 ring-border-card ring-inset'
      }`}
    >
      <span className={`flex size-48 items-center justify-center rounded-full ${main ? 'bg-accent-primary text-text-on-accent' : 'bg-accent-primary-subtle text-accent-primary'}`}>
        <Icon name={icon} size={24} />
      </span>
      {label}
    </button>
  )
}

/** Figma 6a "Sources": a tappable card with the source's icon in a soft accent circle, its name and a chevron.
 *  `library`: straight into the photo library on the iPhone (lib/library). */
function FilePick({ icon, label, accept, capture, library, onPick }: { icon: 'camera' | 'image' | 'file-text'; label: string; accept: string; capture?: boolean; library?: boolean; onPick: (file?: File) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        capture={capture ? 'environment' : undefined}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onPick(file)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        onClick={() => (library ? void openLibrary(ref.current, onPick) : ref.current?.click())}
        className="press flex w-full items-center gap-16 rounded-16 bg-surface-card p-16 text-left ring-1 ring-inset ring-border-card active:bg-surface-subtle data-[state=pressed]:bg-surface-subtle"
      >
          <span className="flex size-control-40 shrink-0 items-center justify-center rounded-full bg-accent-primary-subtle text-accent-primary">
            <Icon name={icon} size={20} />
          </span>
          <span className="flex-1 text-body font-medium text-text-primary">{label}</span>
          <Icon name="chevron-right" size={20} className="shrink-0 text-text-secondary" />
      </button>
    </>
  )
}

/** "Take photo" (Figma 6g): the main button opens the camera. */
function PhotoPick({ onPick }: { onPick: (file: File) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onPick(file)
          e.target.value = ''
        }}
      />
      <Button full size="large" icon="camera" onClick={() => ref.current?.click()}>
        Take photo
      </Button>
    </>
  )
}

/** Figma "Header" of the first-launch sheets: the mini Boo (56) in the step's pose and the title, 12 apart. */
export function SheetHeader({ title, pose = 'idle' }: { title: string; pose?: BooPose }) {
  return (
    <div className="flex items-center gap-12">
      <BooCharacter look="mini" size={56} pose={pose} />
      <h2 className="min-w-0 flex-1 font-display text-title font-medium">{title}</h2>
    </div>
  )
}

/** Figma 6c "Skeleton": a 112 × 140 paper with grey lines and an accent scan line, and the review card to come. */
function ReadingPicture() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center gap-16">
      <svg viewBox="0 0 112 140" className="h-[140px] w-[112px] overflow-hidden rounded-8 shadow-card">
        <rect x="0.5" y="0.5" width="111" height="139" rx="8" style={{ fill: 'var(--surface-card)', stroke: 'var(--border-card)' }} />
        <rect x="16" y="18" width="52" height="8" rx="4" style={{ fill: 'var(--accent-primary)' }} />
        {[
          [36, 80],
          [48, 64],
          [66, 80],
          [78, 72],
          [90, 56],
          [108, 40],
        ].map(([y, w]) => (
          <rect key={y} x="16" y={y} width={w} height="5" rx="2.5" style={{ fill: 'var(--border-card)' }} />
        ))}
        <circle cx="87" cy="115" r="10.25" strokeWidth="1.5" style={{ fill: 'none', stroke: 'var(--accent-primary)' }} />
        <rect className="boo-scan" x="0" y="2" width="112" height="2" style={{ fill: 'var(--accent-primary)' }} />
      </svg>
      <div className="panel-card flex w-full flex-col gap-16 overflow-hidden rounded-24 p-16">
        <div className="flex items-center gap-12">
          <span className="size-avatar-40 rounded-full bg-surface-subtle" />
          <span className="flex flex-col gap-8">
            <span className="h-[10px] w-[120px] rounded-full bg-surface-subtle" />
            <span className="h-[10px] w-[180px] rounded-full bg-surface-subtle" />
          </span>
        </div>
        {[150, 110].map((w) => (
          <div key={w} className="flex items-center justify-between">
            <span className="h-[10px] rounded-full bg-surface-subtle" style={{ width: w }} />
            <span className="h-icon-20 w-[56px] rounded-full bg-surface-subtle" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Figma 6k "Review card · from words": the pet Boo heard about. Looks right saves it; Edit details opens its fields. */
function NewPetReview({ found, onConfirm }: { found: Extract<BooResult, { kind: 'new-pet' }>; onConfirm: (pet: Pet) => void }) {
  const [editing, setEditing] = useState(false)
  const [pet, setPet] = useState<Pet>(() => ({
    id: newId('pet'),
    name: found.name,
    species: found.species,
    breed: found.breed,
    birthDate: found.birthDate,
    // From words the birthday is always worked out from an age; setting a date by hand makes it real
    birthApprox: found.birthDate ? true : undefined,
    weightUnit: weightUnits(found.species)[0],
    allergies: [],
  }))
  const set = (patch: Partial<Pet>) => setPet((p) => ({ ...p, ...patch }))
  return (
    <div className="flex flex-col gap-16">
      <SheetHeader title="Here’s what I found" />
      {editing ? (
        <Card className="flex flex-col gap-8">
          <TextField label="Name" required value={pet.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
          <TextField
            label="Species"
            value={pet.species}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => {
              const species = e.target.value as Species
              set({ species, weightUnit: weightUnits(species)[0] })
            }}
            options={SPECIES.map((s) => ({ value: s, label: speciesLabel(s) }))}
          />
          <TextField label="Breed" value={pet.breed ?? ''} onChange={(e) => set({ breed: e.target.value })} />
          <TextField label="Date of birth" type="date" max={today()} value={pet.birthDate ?? ''} onChange={(e) => set({ birthDate: e.target.value, birthApprox: undefined })} />
        </Card>
      ) : (
        <Card variant="list" className="overflow-hidden">
          <ListRow pet={pet} title={pet.name} subtitle={[speciesLabel(pet.species), pet.breed, ageShort(pet.birthDate)].filter(Boolean).join(' · ')} />
        </Card>
      )}
      <div className="flex flex-col gap-8">
        <Button full size="large" disabled={!pet.name.trim()} onClick={() => onConfirm({ ...pet, name: pet.name.trim(), breed: pet.breed?.trim() || undefined })}>
          Looks right
        </Button>
        {!editing && (
          <Button full variant="ghost" onClick={() => setEditing(true)}>
            Edit details
          </Button>
        )}
      </div>
    </div>
  )
}

type SavedPet = { petId: string; petName: string; documentId: string; isNew: boolean }

/** Review card for a paper: every pet on it with its vaccines and medicines, uncertain fields highlighted, "Looks right". */
function PaperReview({ paper, onConfirm }: { paper: ParsedPaper; onConfirm: (saved: SavedPet[], ahead: boolean) => void }) {
  const app = useApp()
  // Everything Boo read can be corrected before it is saved. `same`: the answer to "Is this the same Rocky?"
  const [forms, setForms] = useState(paper.pets.map((p) => ({ name: p.name, species: p.species, breed: p.breed, birthDate: p.birthDate, vaccines: p.vaccines, same: undefined as boolean | undefined })))
  const edit = (i: number, patch: Partial<(typeof forms)[number]>) => setForms((fs) => fs.map((f, j) => (j === i ? { ...f, ...patch } : f)))
  const existingOf = (name: string) => app.pets.find((p) => p.name.toLowerCase() === name.trim().toLowerCase())
  /** A pet with this name is already here: true — the same pet, false — a new one, undefined — Boo has to ask.
   *  The same name and species is taken as the same pet unless the owner says otherwise. */
  const sameOf = (form: (typeof forms)[number]) => {
    const match = existingOf(form.name)
    return match ? (form.same ?? (match.species === form.species ? true : undefined)) : false
  }
  const editVaccine = (i: number, j: number, patch: Partial<{ given: string; due: string }>) => edit(i, { vaccines: forms[i].vaccines.map((v, k) => (k === j ? { ...v, ...patch } : v)) })
  // The paper itself is kept under the first document's name
  const file = useUi.getState().paperFile

  const confirm = () => {
    let fileName: string | undefined
    const saved = paper.pets.map((found, i): SavedPet => {
      const form = forms[i]
      const existing = sameOf(form) ? existingOf(form.name) : undefined
      const petId = existing?.id ?? newId('pet')
      const pet: Pet = existing ?? { id: petId, name: form.name.trim(), species: form.species, breed: form.breed, birthDate: form.birthDate, weightUnit: weightUnits(form.species)[0], allergies: [] }
      // The same paper snapped twice: nothing is filed again, only a vaccine the folder doesn't have yet
      const same = existing && app.documents.find((d) => d.petId === petId && d.title === paper.title && d.date === paper.date && (d.clinic ?? '') === (paper.clinic ?? ''))
      const documentId = same?.id ?? newId('doc')
      const vaccines: Vaccine[] = form.vaccines
        .filter((v) => !app.vaccines.some((x) => x.petId === petId && x.documentId && x.name === v.name && x.given === v.given))
        .map((v) => ({ id: newId('vax'), petId, documentId, ...v }))
      if (same) {
        app.addPaper({ pet, isNewPet: false, vaccines, records: [] })
        return { petId, petName: pet.name, documentId, isNew: false }
      }
      const records: PetRecord[] = [
        // The total is filed once, with the first pet on the paper (it is one sum; splitting it would be made up)
        { id: newId('rec'), petId, type: 'document', date: paper.date, title: paper.title, detail: [paper.clinic, paper.amount].filter(Boolean).join(' · '), documentId, ...(i === 0 && { amount: parseUsd(paper.amount) }) },
      ]
      if (vaccines.length)
        records.push({ id: newId('rec'), petId, type: 'vaccine', date: paper.date, title: `${form.vaccines.map((v) => shortVaccine(v.name)).join(', ')} given`, documentId })
      const clinic = found.meds.filter((m) => m.where === 'clinic')
      if (clinic.length)
        records.push({ id: newId('rec'), petId, type: 'meds', date: paper.date, title: `Given at the clinic: ${clinic.map((m) => m.name).join(', ')}`, documentId })
      // A medicine to give at home with "how often" and "how long" becomes a course from the visit day; the days
      // still ahead get reminders (only on its days: every other day, Mon/Wed/Fri). Without them, with days of the week
      // the paper doesn't name, or if the course is over, it is filed as a record.
      const courses: Parameters<typeof app.addMed>[] = []
      for (const m of found.meds.filter((x) => x.where !== 'clinic')) {
        const daysKnown = !m.often || oftenSet(m)
        const until = m.perDay && m.days && m.where === 'home' && daysKnown ? addDays(paper.date, m.days - 1) : undefined
        if (until && until >= today()) {
          const medId = newId('med')
          const med = { start: paper.date, until, ...(m.often && m.often !== 'day' && { often: m.often, weekdays: m.weekdays }) }
          courses.push([
            { id: medId, petId, name: m.name, dose: m.dose || howOften(m.perDay!), ...med },
            planDoses({ petId, medId, title: m.name, med, times: courseTimes(m.perDay!), from: paper.date > today() ? paper.date : today() }),
            { id: newId('rec'), petId, type: 'meds', date: paper.date, title: `Started ${m.name}`, detail: medLine(m), documentId, medId },
          ])
        } else records.push({ id: newId('rec'), petId, type: 'meds', date: paper.date, title: m.name, detail: medLine(m) || undefined, documentId })
      }
      fileName ??= file && paperFileName(documentId, file)
      app.addPaper({ pet, isNewPet: !existing, document: { id: documentId, petId, title: paper.title, clinic: paper.clinic, date: paper.date, fileName }, vaccines, records })
      for (const c of courses) app.addMed(...c)
      return { petId, petName: pet.name, documentId, isNew: !existing }
    })
    if (file && fileName) void keepPaper(fileName, file)
    onConfirm(saved, forms.some((f) => f.vaccines.some((v) => v.due && v.due >= today())))
  }

  return (
    <div>
      <p className="text-body-s font-medium text-accent-primary">Boo found</p>
      <h2 className="font-display text-title font-medium">
        {paper.title} · {formatDay(paper.date)}
      </h2>
      {paper.clinic && <p className="text-body-s text-text-secondary">{paper.clinic}</p>}
      {paper.pets.length > 1 && (
        <p className="mt-16 text-body-s text-text-primary">
          This paper has {paper.pets.length} pets: {paper.pets.map((p) => p.name || 'no name').join(', ')}.
        </p>
      )}

      {paper.pets.map((found, i) => {
        const match = existingOf(forms[i].name)
        const same = sameOf(forms[i])
        const home = found.meds.filter((m) => m.where !== 'clinic')
        const clinic = found.meds.filter((m) => m.where === 'clinic')
        return (
          <section key={i} aria-label={forms[i].name || undefined} className={i > 0 ? 'mt-24 border-t border-border-card pt-16' : ''}>
            {match ? (
              <div className="mt-16 flex flex-col gap-8 rounded-16 bg-accent-primary-subtle p-12">
                <p className="text-body-s font-medium text-accent-primary">Is this the same {match.name}?</p>
                <div role="radiogroup" aria-label={`Is this the same ${match.name}?`} className="flex flex-wrap gap-8">
                  <Chip role="radio" active={same === true} onClick={() => edit(i, { same: true })}>
                    Yes
                  </Chip>
                  <Chip role="radio" active={same === false} onClick={() => edit(i, { same: false })}>
                    No, a new pet
                  </Chip>
                </div>
                {same === true && <p className="text-body-s text-accent-primary">This goes into {match.name}’s folder.</p>}
              </div>
            ) : (
              <p className="mt-16 text-body-s text-text-secondary">New pet — I’ll create a folder.</p>
            )}

            <div className="mt-12 grid grid-cols-2 gap-8">
              <TextField label="Name" value={forms[i].name} onChange={(e) => edit(i, { name: e.target.value })} />
              <TextField
                label="Species"
                value={forms[i].species}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => edit(i, { species: e.target.value as Species })}
                options={SPECIES.map((s) => ({ value: s, label: speciesLabel(s) }))}
              />
              <TextField label="Breed" value={forms[i].breed} onChange={(e) => edit(i, { breed: e.target.value })} />
              <TextField label="Born" type="date" max={today()} value={forms[i].birthDate} onChange={(e) => edit(i, { birthDate: e.target.value })} needsCheck={found.unsure.includes('birthDate')} />
            </div>

            {forms[i].vaccines.length > 0 && (
              <Card variant="list" className="mt-12 overflow-hidden">
                <p className="px-16 pt-12 pb-4 text-caption font-medium text-text-secondary">Vaccines</p>
                <ul>
                  {forms[i].vaccines.map((v, j) => (
                    <li key={j} className="flex flex-col gap-8 border-t border-surface-subtle px-16 py-12">
                      <p className="text-body-s font-medium text-text-primary">{v.name}</p>
                      <div className="grid grid-cols-2 gap-8">
                        <TextField label="Given" type="date" max={today()} value={v.given} onChange={(e) => editVaccine(i, j, { given: e.target.value })} needsCheck={found.unsure.includes(`vaccines[${j}].given`)} />
                        <TextField label="Due" type="date" value={v.due} onChange={(e) => editVaccine(i, j, { due: e.target.value })} needsCheck={found.unsure.includes(`vaccines[${j}].due`)} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {home.length > 0 && (
              <Card variant="list" className="mt-12 overflow-hidden">
                <p className="px-16 pt-12 pb-4 text-caption font-medium text-text-secondary">Medicines to give at home</p>
                <ul className="text-body-s">
                  {home.map((m, j) => (
                    <li key={j} className="border-t border-surface-subtle px-16 py-8">
                      <p className="font-medium text-text-primary">{m.name}</p>
                      {medLine(m) && <p className="text-text-secondary">{medLine(m)}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {clinic.length > 0 && <p className="mt-8 text-body-s text-text-secondary">Given at the clinic: {clinic.map((m) => m.name).join(', ')}.</p>}
          </section>
        )
      })}

      {paper.amount && <p className="mt-8 text-body-s text-text-secondary">Amount: {paper.amount}</p>}

      <div className="mt-16">
        <Button full icon="check" onClick={confirm} disabled={forms.some((f) => !f.name.trim() || sameOf(f) === undefined || f.vaccines.some((v) => !v.given))}>
          Looks right
        </Button>
      </div>
    </div>
  )
}

/** "½ tablet · twice a day · 10 days" — only what the paper says. */
const medLine = (m: PaperMed) => [m.dose, m.perDay && howOften(m.perDay), oftenText(m), m.days && `${m.days} day${m.days === 1 ? '' : 's'}`].filter(Boolean).join(' · ')

/** Figma 8b / 10 / 8c: a short conversation — your phrase on the right, Boo's reply under it, then what to do. */
function YouSaid({ children }: { children: ReactNode }) {
  return <p className="ml-auto w-fit max-w-4/5 rounded-24 bg-surface-subtle px-16 py-8 text-body-s text-text-primary">{children}</p>
}

function BooSays({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-12">
      <BooCharacter look="mini" size={40} animated={false} />
      <p className="min-w-0 flex-1 pt-8 text-body text-text-primary">{children}</p>
    </div>
  )
}

function ResultView({ result, phrase, onBack, onPick }: { result: BooResult; phrase: string; onBack: () => void; onPick: (petIds: string[]) => void }) {
  const app = useApp()
  const { showToast } = useUi()
  // Finished: the next thing said in the same phrase, or close Boo
  const closeBoo = useDone()
  const navigate = useNavigate()
  const queue = useContext(BooQueue)
  const said = (
    <>
      {queue && <p className="text-center text-caption text-text-secondary">{queue.label}</p>}
      {phrase && <YouSaid>{phrase}</YouSaid>}
    </>
  )
  const call = (phone: string) => {
    window.location.href = `tel:${phone}`
  }

  if (result.kind === 'which-pet') {
    const pets = result.candidates.map((id) => petById(app.pets, id)).filter(Boolean) as Pet[]
    return (
      <div className="flex flex-col gap-16 pt-8">
        {said}
        <BooSays>Which pet is this for?</BooSays>
        <div className="grid grid-cols-3 gap-8">
          {pets.map((p) => (
            <PetTile key={p.id} pets={[p]} label={p.name} onClick={() => onPick([p.id])} />
          ))}
          {pets.length === 2 && <PetTile pets={pets} label="Both" onClick={() => onPick(pets.map((p) => p.id))} />}
        </div>
      </div>
    )
  }

  if (result.kind === 'red-flag') {
    const pet = result.petId ? petById(app.pets, result.petId) : undefined
    const vet = pet?.vet ?? app.pets.find((p) => p.vet)?.vet
    return (
      <div className="flex flex-col gap-16 pt-8">
        {said}
        <BooSays>That sounds worth a call to your vet today.</BooSays>
        <div className="flex flex-col gap-8">
          {vet && (
            <Button full size="large" icon="phone" onClick={() => call(vet.phone)}>
              Call {vet.name}
            </Button>
          )}
          {pet && (
            // What an emergency vet asks for, ready to hand over (COMPONENTS §60)
            <Button
              full
              variant="secondary"
              icon="share"
              onClick={() => {
                useUi.getState().closeBoo()
                navigate(`/share?pet=${pet.id}&set=emergency`)
              }}
            >
              Share emergency record
            </Button>
          )}
          {pet && (
            <Button
              full
              variant="ghost"
              onClick={() => {
                const id = newId('rec')
                app.addRecord({ id, petId: pet.id, type: 'health', date: today(), time: nowTime(), title: result.text.replace(/\.$/, ''), said: phrase || result.text })
                showToast(`Saved to ${pet.name}’s notes`, () => app.removeRecord(id))
                closeBoo()
              }}
            >
              I’ll watch {pet.name} — save it
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (result.kind === 'answer') {
    const pet = result.petId ? petById(app.pets, result.petId) : undefined
    const task = result.taskId ? app.tasks.find((t) => t.id === result.taskId) : undefined
    return (
      <div className="flex flex-col gap-16 pt-8">
        {said}
        <BooSays>{result.text}</BooSays>
        {result.source && (
          <Card variant="list" className="overflow-hidden">
            <ListRow
              icon="file-text"
              iconTone="soft"
              title={result.source.label}
              subtitle={result.source.detail}
              trailing="chevron"
              onClick={() => {
                // Leaving for another screen: Boo closes, whatever was still waiting
                useUi.getState().closeBoo()
                navigate(result.source!.to)
              }}
            />
          </Card>
        )}
        {task ? (
          <div className="flex gap-8 [&>*]:flex-1">
            {pet?.vet && <Button onClick={() => call(pet.vet!.phone)}>Book vet</Button>}
            <Button
              variant="secondary"
              onClick={() => {
                // Remind me: the same reminder again tomorrow at 9:00
                const id = newId('task')
                app.addTask({ ...task, id, date: addDays(today(), 1), time: '09:00', remind: true, doneAt: undefined })
                showToast('Saved', () => app.removeTask(id))
                closeBoo()
              }}
            >
              Remind me
            </Button>
          </div>
        ) : (
          <>
            {result.action?.kind === 'call' && (
              <Button full icon="phone" onClick={() => call(result.action!.kind === 'call' ? result.action!.phone : '')}>
                Call
              </Button>
            )}
            {result.action?.kind === 'done' && (
              <Button
                full
                onClick={() => {
                  const id = result.action!.kind === 'done' ? result.action!.taskId : ''
                  const done = app.tasks.find((t) => t.id === id)
                  if (!done) return
                  app.toggleTask(id)
                  showToast(`${done.title} — done`, () => app.toggleTask(id))
                  closeBoo()
                }}
              >
                Done
              </Button>
            )}
            {queue?.more ? (
              <Button full variant="secondary" onClick={queue.done}>
                Next
              </Button>
            ) : (
              <Button variant="ghost" onClick={onBack} className="-ml-16 self-start">
                Ask something else
              </Button>
            )}
          </>
        )}
      </div>
    )
  }

  if (result.kind === 'symptom') {
    const pet = petById(app.pets, result.petId)!
    return <SymptomReview key={result.title} pet={pet} result={result} phrase={phrase} said={said} />
  }

  if (result.kind === 'reminder') {
    const pet = petById(app.pets, result.petId)!
    return <ReminderReview key={result.title} pet={pet} result={result} said={said} />
  }

  if (result.kind === 'meds') {
    const pets = (result.petIds ?? [result.petId]).map((id) => petById(app.pets, id)).filter(Boolean) as Pet[]
    return <MedsReview key={result.name} pets={pets} result={result} phrase={phrase} said={said} />
  }

  return (
    <div className="flex flex-col gap-16 pt-8">
      {said}
      <BooSays>I’m not sure what to do with that yet. Try “Cleo weighs 3.9 kg” or “When is Rocky’s rabies due?”.</BooSays>
      <Button variant="ghost" onClick={onBack} className="-ml-16 self-start">
        Back
      </Button>
    </div>
  )
}

/** Figma 8b pet tile: the photo (56) and the name; "Both" overlaps two photos. */
function PetTile({ pets, label, onClick }: { pets: Pet[]; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press panel-card flex min-h-control-64 flex-col items-center gap-8 rounded-24 py-16">
      <span className="flex">
        {pets.map((p, i) => (
          <span key={p.id} className={i > 0 ? '-ml-16' : ''}>
            <PetAvatar pet={p} size="md" outlined={pets.length > 1} />
          </span>
        ))}
      </span>
      <span className="text-body font-medium text-text-primary">{label}</span>
    </button>
  )
}

/** Lengths of a course to pick from when the owner didn't say; "none" = no end date. */
const COURSE_DAYS: (number | 'none')[] = [5, 7, 10, 14, 'none']
const PER_DAY: { value: number; label: string }[] = [
  { value: 1, label: 'Once' },
  { value: 2, label: 'Twice' },
  { value: 3, label: '3 times' },
]

/** A new course of meds (Figma draft "Meds · how often", M1–M4). What the phrase didn't say — how many times a day,
 *  on which days, for how long — Boo asks right here with answers to tap ("Rocky needs ear drops 3 times a week" →
 *  "Which days?"); nothing is saved until all of it is known, and Boo never picks the days itself. "No end date": the
 *  med has no end, and each dose is a reminder that comes back. */
function MedsReview({ pets, result, phrase, said }: { pets: Pet[]; result: Extract<BooResult, { kind: 'meds' }>; phrase: string; said: ReactNode }) {
  const app = useApp()
  const { showToast } = useUi()
  // Finished: the next thing said in the same phrase, or close Boo
  const closeBoo = useDone()
  const [perDayPick, setPerDayPick] = useState<number | 'other' | undefined>(result.perDay)
  const [perDayText, setPerDayText] = useState('')
  const [often, setOften] = useState<RoutineOften | undefined>(result.often)
  const [weekdays, setWeekdays] = useState<number[]>(result.weekdays ?? [])
  const [daysPick, setDaysPick] = useState<number | 'none' | 'other' | undefined>(result.days)
  const [daysText, setDaysText] = useState('')
  // "Other": the owner's own number (up to 12 doses a day, up to a year)
  const typed = (text: string, max: number) => {
    const n = Number(text)
    return Number.isInteger(n) && n >= 1 && n <= max ? n : undefined
  }
  const perDay = perDayPick === 'other' ? typed(perDayText, 12) : perDayPick
  const days = daysPick === 'other' ? typed(daysText, 365) : daysPick
  const until = typeof days === 'number' ? addDays(today(), days - 1) : undefined
  const course = { often, weekdays: often === 'week' || often === 'days' ? weekdays : undefined }
  const ready = !!perDay && !!days && oftenSet(course)
  const dose = result.dose || (perDay ? howOften(perDay) : '')
  // "Twice a day · 3 times a week" until the days are picked, then "Twice a day · Mon, Wed, Fri"
  const when = oftenSet(course) ? oftenText(course) : result.perWeek ? `${result.perWeek} times a week` : ''
  const line = [result.dose, perDay && howOften(perDay), when, typeof days === 'number' ? `${days} day${days === 1 ? '' : 's'} · until ${formatDay(until!)}` : days === 'none' && 'no end date']
    .filter(Boolean)
    .map((x, i) => (i === 0 ? String(x)[0].toUpperCase() + String(x).slice(1) : x))
    .filter((x, i, all) => all.indexOf(x) === i)
    .join(' · ')

  const save = () => {
    if (!ready) return
    const before = useApp.getState()
    const times = courseTimes(perDay)
    for (const pet of pets) {
      const medId = newId('med')
      const med = { start: today(), ...(until && { until }), ...(often !== 'day' && course) }
      app.addMed({ id: medId, petId: pet.id, name: result.name, dose, ...med }, planDoses({ petId: pet.id, medId, title: result.name, med, times }), {
        id: newId('rec'),
        medId,
        petId: pet.id,
        type: 'meds',
        date: today(),
        said: phrase || undefined,
        title: `Started ${result.name}`,
        detail: [dose, oftenText(course)].filter(Boolean).join(' · ') + (days === 'none' ? ' · no end date' : ` for ${days} day${days === 1 ? '' : 's'}`),
      })
    }
    showToast(`${result.name} added to ${pets.map((p) => p.name).join(' & ')}’s schedule`, () => app.restore({ meds: before.meds, tasks: before.tasks, records: before.records }))
    closeBoo()
  }

  const picker = (label: string) => <WeekdayPicker label={label} multiple={often === 'days'} value={weekdays} onChange={setWeekdays} />
  return (
    <div className="flex flex-col gap-16 pt-8">
      {said}
      <ReviewShell pets={pets} kind="New course of meds" title={result.name} confirmDisabled={!ready} onConfirm={save}>
        {line && <p className="mt-8 text-body text-text-secondary">{line}</p>}
        {!result.perDay && (
          <div className="mt-12">
            <p className="text-body">How many times a day?</p>
            <div role="radiogroup" aria-label="How many times a day?" className="mt-8 flex flex-wrap gap-8">
              {PER_DAY.map((o) => (
                <Chip key={o.value} role="radio" active={perDayPick === o.value} onClick={() => setPerDayPick(o.value)}>
                  {o.label}
                </Chip>
              ))}
              <Chip role="radio" active={perDayPick === 'other'} onClick={() => setPerDayPick('other')}>
                Other
              </Chip>
            </div>
            {perDayPick === 'other' && (
              <TextField label="Times a day" type="number" inputMode="numeric" min={1} max={12} value={perDayText} onChange={(e) => setPerDayText(e.target.value)} className="mt-8" autoFocus />
            )}
          </div>
        )}
        {!result.often ? (
          <div className="mt-12">
            <p className="text-body">How often?</p>
            <div role="radiogroup" aria-label="How often?" className="mt-8 flex flex-wrap gap-8">
              {OFTEN.map((o) => (
                <Chip
                  key={o.key}
                  role="radio"
                  active={often === o.key}
                  onClick={() => {
                    setOften(o.key)
                    if (o.key === 'week') setWeekdays((w) => w.slice(0, 1))
                  }}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            {(often === 'week' || often === 'days') && <div className="mt-8">{picker(often === 'week' ? 'Which day?' : 'Which days?')}</div>}
          </div>
        ) : (
          (often === 'week' || often === 'days') &&
          !result.weekdays?.length && (
            <div className="mt-12">
              <p className="text-body">{often === 'week' ? 'Which day?' : 'Which days?'}</p>
              <div className="mt-8">{picker(often === 'week' ? 'Which day?' : 'Which days?')}</div>
            </div>
          )
        )}
        {!result.days && (
          <div className="mt-12">
            <p className="text-body">For how long?</p>
            <div role="radiogroup" aria-label="For how long?" className="mt-8 flex flex-wrap gap-8">
              {COURSE_DAYS.map((d) => (
                <Chip key={d} role="radio" active={daysPick === d} onClick={() => setDaysPick(d)}>
                  {d === 'none' ? 'No end date' : `${d} days`}
                </Chip>
              ))}
              <Chip role="radio" active={daysPick === 'other'} onClick={() => setDaysPick('other')}>
                Other
              </Chip>
            </div>
            {daysPick === 'other' && (
              <TextField label="Number of days" type="number" inputMode="numeric" min={1} max={365} value={daysText} onChange={(e) => setDaysText(e.target.value)} className="mt-8" autoFocus />
            )}
          </div>
        )}
      </ReviewShell>
    </div>
  )
}

/** A symptom (Figma 9 · Review card): Boo's follow-up question with answers to tap, and a title that can be corrected. */
function SymptomReview({ pet, result, phrase, said }: { pet: Pet; result: Extract<BooResult, { kind: 'symptom' }>; phrase: string; said: ReactNode }) {
  const app = useApp()
  const { showToast } = useUi()
  // Finished: the next thing said in the same phrase, or close Boo
  const closeBoo = useDone()
  const [title, setTitle] = useState(result.title)
  const [answers, setAnswers] = useState<(string | undefined)[]>([])
  const picked = answers.filter(Boolean) as string[]
  const vet = pet.vet ?? app.pets.find((p) => p.vet)?.vet
  return (
    <div className="flex flex-col gap-16 pt-8">
      {said}
      <ReviewShell
        pets={[pet]}
        kind="Symptom"
        title={title}
        onTitle={setTitle}
        confirmDisabled={!title.trim()}
        onConfirm={() => {
          const id = newId('rec')
          app.addRecord({
            id,
            petId: pet.id,
            type: 'health',
            date: today(),
            time: nowTime(),
            title: title.trim(),
            said: phrase || undefined,
            question: result.question,
            ...(picked.length > 0 && { answers: picked, detail: answersLine(picked) }),
          })
          showToast(`Saved to ${pet.name}'s history`, () => app.removeRecord(id))
          closeBoo()
        }}
      >
        <p className="mt-12 text-body">{result.question}</p>
        <AnswerChips answers={answers} onAnswer={setAnswers} />
      </ReviewShell>
      {/* Boo files it and never weighs it: the same quiet line for every animal and every symptom, with the vet one
          tap away (COMPONENTS §62) */}
      <div className="flex items-center justify-between gap-12">
        <p className="min-w-0 flex-1 text-body-s text-text-secondary">Worried? Your vet is one tap away.</p>
        {vet && (
          <Button variant="secondary" icon="phone" onClick={() => {
              window.location.href = `tel:${vet.phone}`
            }}
          >
            Call
          </Button>
        )}
      </div>
    </div>
  )
}

/** "Remind me to book grooming on Friday at 3": the title, day and time can be corrected; without a day there is
 *  nothing to save yet (Boo doesn't pick one). */
function ReminderReview({ pet, result, said }: { pet: Pet; result: Extract<BooResult, { kind: 'reminder' }>; said: ReactNode }) {
  const app = useApp()
  const { showToast } = useUi()
  // Finished: the next thing said in the same phrase, or close Boo
  const closeBoo = useDone()
  const [title, setTitle] = useState(result.title)
  const [date, setDate] = useState(result.date ?? '')
  const [time, setTime] = useState(result.time ?? '')
  const [repeat, setRepeat] = useState<Repeat | ''>(result.repeat ?? '')
  return (
    <div className="flex flex-col gap-16 pt-8">
      {said}
      <ReviewShell
        pets={[pet]}
        kind="Reminder"
        title={title}
        onTitle={setTitle}
        confirmDisabled={!title.trim() || !date}
        onConfirm={() => {
          const id = newId('task')
          app.addTask({ id, petId: pet.id, kind: 'reminder', title: title.trim(), date, time: time || undefined, remind: true, repeat: repeat || undefined })
          showToast(`${title.trim()} added to ${pet.name}’s schedule`, () => app.removeTask(id))
          closeBoo()
        }}
      >
        <div className="mt-12 grid grid-cols-2 gap-8">
          <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} needsCheck={!result.date && !date} />
          <TextField label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <TextField label="Repeat" className="mt-8" value={repeat} onChange={(e: ChangeEvent<HTMLSelectElement>) => setRepeat(e.target.value as Repeat | '')} options={REPEATS} />
      </ReviewShell>
    </div>
  )
}

type HandKind = 'weight' | 'note' | 'vaccine' | 'reminder' | 'expense'
const HAND_KINDS: { what: HandKind; label: string; icon: 'weight' | 'file-text' | 'syringe' | 'bell' | 'bag' }[] = [
  { what: 'weight', label: 'Weight', icon: 'weight' },
  { what: 'note', label: 'Note', icon: 'file-text' },
  { what: 'vaccine', label: 'Vaccine', icon: 'syringe' },
  { what: 'reminder', label: 'Reminder', icon: 'bell' },
  { what: 'expense', label: 'Expense', icon: 'bag' },
]

/** Add by hand: the pet (picked, never guessed), the few fields of that kind, Save. Saved like Boo saves it. */
function HandForm({ what }: { what: HandKind }) {
  const app = useApp()
  const { closeBoo, showToast } = useUi()
  // Opened from a quick-add chip: the pet (in its folder) and the day (in Schedule) are already known
  const asked = useUi((s) => (s.booStart === 'hand' ? s.booHand : undefined))
  const [petId, setPetId] = useState(asked?.petId ?? (app.pets.length === 1 ? app.pets[0].id : ''))
  const [title, setTitle] = useState('')
  const [weight, setWeight] = useState('')
  const [date, setDate] = useState(asked?.date ?? (what === 'reminder' ? '' : today()))
  const [time, setTime] = useState('')
  const [due, setDue] = useState('')
  const [repeat, setRepeat] = useState<Repeat | ''>('')
  const [amount, setAmount] = useState('')
  const pet = petById(app.pets, petId)
  const value = parseFloat(weight.replace(',', '.'))
  const spent = parseFloat(amount.replace(',', '.'))
  const ready = !!pet && !!date && (what === 'weight' ? value > 0 : title.trim() !== '') && (what !== 'expense' || spent > 0)

  const save = () => {
    if (!pet || !ready) return
    const before = useApp.getState()
    const name = title.trim()
    if (what === 'weight') app.addRecord({ id: newId('rec'), petId, type: 'weight', date, time: date === today() ? nowTime() : undefined, title: 'Weight', value })
    else if (what === 'expense') app.addRecord({ id: newId('rec'), petId, type: 'expense', date, title: name, amount: Math.round(spent * 100) / 100 })
    else if (what === 'note') app.addRecord({ id: newId('rec'), petId, type: 'note', date, time: date === today() ? nowTime() : undefined, title: name })
    else if (what === 'vaccine') {
      // Like a vaccine from a paper: the vaccine, a line in History, and a reminder if the next one is still ahead
      useApp.setState((s) => ({
        vaccines: [...s.vaccines, { id: newId('vax'), petId, name, given: date, ...(due && { due }) }],
        records: [...s.records, { id: newId('rec'), petId, type: 'vaccine', date, title: `${shortVaccine(name)} given` }],
        tasks: due && due >= today() ? [...s.tasks, { id: newId('task'), petId, kind: 'vaccine', title: name, detail: 'vaccine due', vaccine: name, date: due, remind: true }] : s.tasks,
      }))
    } else app.addTask({ id: newId('task'), petId, kind: 'reminder', title: name, date, time: time || undefined, remind: true, repeat: repeat || undefined })
    const undo = () => app.restore({ records: before.records, vaccines: before.vaccines, tasks: before.tasks })
    showToast(what === 'reminder' ? `${name} added to ${pet.name}’s schedule` : `Saved to ${pet.name}’s history`, undo)
    closeBoo()
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="flex flex-col gap-16"
    >
      <SheetHeader title={HAND_KINDS.find((k) => k.what === what)!.label} />
      {app.pets.length > 1 && (
        <div role="radiogroup" aria-label="Pet" className="swipe-row -mx-24 -my-4 flex gap-8 px-24 py-4">
          {app.pets.map((p) => (
            <Chip key={p.id} role="radio" active={petId === p.id} onClick={() => setPetId(p.id)}>
              {p.name}
            </Chip>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-8">
        {/* Usual kinds of care for this pet's species: a tap fills in the title */}
        {what === 'reminder' && pet && (
          <div role="group" aria-label="Kinds of care" className="swipe-row -mx-24 -my-4 flex gap-8 px-24 py-4">
            {carePresets(pet.species).map((c) => (
              <Chip key={c} role="button" active={title === c} onClick={() => setTitle(c)}>
                {c}
              </Chip>
            ))}
          </div>
        )}
        {what === 'weight' ? (
          <TextField label={pet ? `Weight (${pet.weightUnit})` : 'Weight'} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} autoComplete="off" />
        ) : (
          <TextField label={what === 'vaccine' ? 'Vaccine' : 'Title'} value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        )}
        {what === 'reminder' ? (
          <>
            <div className="grid grid-cols-2 gap-8">
              <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <TextField label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <TextField label="Repeat" value={repeat} onChange={(e: ChangeEvent<HTMLSelectElement>) => setRepeat(e.target.value as Repeat | '')} options={REPEATS} />
          </>
        ) : what === 'vaccine' ? (
          <div className="grid grid-cols-2 gap-8">
            <TextField label="Given" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
            <TextField label="Due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
        ) : what === 'expense' ? (
          <div className="grid grid-cols-2 gap-8">
            <TextField label="Amount ($)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoComplete="off" />
            <TextField label="Date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        ) : (
          <TextField label="Date" type="date" max={today()} trailingIcon="calendar" value={date} onChange={(e) => setDate(e.target.value)} />
        )}
      </div>
      <Button full size="large" type="submit" disabled={!ready}>
        Save
      </Button>
    </form>
  )
}

function ReviewShell({ pets, kind, title, onTitle, confirmDisabled, children, onConfirm }: { pets: Pet[]; kind: string; title: string; /** The title can be corrected before saving */ onTitle?: (title: string) => void; confirmDisabled?: boolean; children: ReactNode; onConfirm: () => void }) {
  return (
    <div className="pt-4">
      <div className="flex items-center gap-12">
        <span className="flex shrink-0">
          {pets.map((p, i) => (
            <span key={p.id} className={i > 0 ? '-ml-16' : ''}>
              <PetAvatar pet={p} size="md" outlined={pets.length > 1} />
            </span>
          ))}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-body-s font-medium text-accent-primary">{kind}</p>
          {onTitle ? (
            <input
              aria-label="Title"
              value={title}
              onChange={(e) => onTitle(e.target.value)}
              className="w-full border-b border-border-control bg-transparent py-4 font-display text-title font-medium text-text-primary outline-none focus-visible:border-accent-primary"
            />
          ) : (
            <h2 className="font-display text-title font-medium">{title}</h2>
          )}
        </div>
      </div>
      {children}
      <div className="mt-16">
        <Button full icon="check" onClick={onConfirm} disabled={confirmDisabled}>
          Looks right
        </Button>
      </div>
    </div>
  )
}

/** Talk: listens until Done (lib/speech.ts: the iPhone's speech recognition, or the browser's). */
function Talk({ onDone, onType, onNotHeard, onMicOff }: { onDone: (text: string) => void; onType: () => void; onNotHeard: () => void; onMicOff: () => void }) {
  const [heard, setHeard] = useState('')
  const [supported, setSupported] = useState(canListen)
  const recRef = useRef<{ stop: () => void } | null>(null)
  const { language, languages, setLanguage } = useSpeechLanguage()
  /** Heard before the language was changed: kept in front of what comes next. */
  const before = useRef('')
  const heardNow = useRef('')
  // Listening starts once (and again in another language); it reads the latest callbacks through a ref
  const events = useRef({ onNotHeard, onMicOff })
  useEffect(() => {
    events.current = { onNotHeard, onMicOff }
  }, [onNotHeard, onMicOff])

  useEffect(() => {
    // Pet names help the phone hear "Milo" rather than "my low"
    const names = useApp.getState().pets.map((p) => p.name)
    recRef.current = listen(
      {
        onText: (t) => {
          heardNow.current = [before.current, t].filter(Boolean).join(' ')
          setHeard(heardNow.current)
        },
        onNothing: () => events.current.onNotHeard(),
        onDenied: () => events.current.onMicOff(),
        // In the iPhone app this is a passing failure (the audio didn't start): "I didn't catch that", try again.
        // A browser without speech recognition says it can't listen.
        onUnavailable: () => (Capacitor.isNativePlatform() ? events.current.onNotHeard() : setSupported(false)),
      },
      names,
      language,
    )
    return () => {
      recRef.current?.stop()
      before.current = heardNow.current
    }
  }, [language])

  return (
    <div className="flex flex-col items-center py-24 text-center">
      <BooCharacter state={supported ? 'listening' : 'idle'} animated={supported} />
      {supported ? (
        <>
          <p className="mt-16 font-display text-title font-medium">Listening…</p>
          <p className="mt-8 min-h-control-44 text-body text-text-secondary">{heard || 'Say something like “Rocky threw up this morning”'}</p>
          <div className="mt-16 flex items-center gap-8">
            {languages.length > 1 && <LanguagePick languages={languages} value={language} onChange={setLanguage} />}
            <Button variant="ghost" onClick={() => onDone('')}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                recRef.current?.stop()
                if (heard.trim()) onDone(heard)
                else onNotHeard()
              }}
            >
              Done
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-16 font-display text-title font-medium">Voice works in the iPhone app</p>
          <p className="mt-8 text-body text-text-secondary">This browser can’t listen. Type to Boo instead.</p>
          <Button variant="secondary" onClick={onType} className="mt-16">
            Type instead
          </Button>
        </>
      )}
    </div>
  )
}
