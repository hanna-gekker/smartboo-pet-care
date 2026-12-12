import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Checkbox } from '../components/Checkbox'
import { ColorSwatches } from '../components/ColorSwatches'
import { PackCard } from '../components/PackCard'
import { PetAvatar } from '../components/PetAvatar'
import { PhotoStyleChoice, type PhotoStyle } from '../components/PhotoStyleChoice'
import { SpeciesTile } from '../components/SpeciesTile'
import { StepBar } from '../components/StepBar'
import { TextField } from '../components/TextField'
import { Chip, StackScreen } from '../components/ui'
import { newId, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { Pet, PetColor, Species, WeightUnit } from '../data/types'
import { addMonths, nowTime, today } from '../lib/dates'
import { pickPetColor, SPECIES_COLOR } from '../lib/petColors'
import { packCardFacts, sharePackCard } from '../lib/packCard'
import { openLibrary } from '../lib/library'
import { petPhoto } from '../lib/photo'
import { POPULAR_BREEDS, SPECIES, speciesLabel } from '../lib/species'
import { getsWeighed, weightUnits } from '../lib/weight'

type Step = 'species' | 'photo' | 'name' | 'breed' | 'birthday' | 'weight' | 'done'

const NOT_SURE = "I'm not sure"

/**
 * Figma "Add your pet · step by step" (A1–A6): one question per screen, the steps follow the species.
 * Species → photo (decided Nov 30: on the iPhone the pet is cut out of the background and sits in its frame like a
 * sticker) → name and frame colour → breed (kind, for fish) → birthday → weight (not for fish) → all set.
 */
export function AddPet() {
  const navigate = useNavigate()
  const openBoo = useUi((s) => s.openBoo)
  const { pets, addPet, addRecord } = useApp()

  const [step, setStep] = useState<Step>('species')
  const [species, setSpecies] = useState<Species>()
  const [name, setName] = useState('')
  const [color, setColor] = useState<PetColor>('ocean')
  /** The picked photo: the plain one and, on the iPhone, the pet cut out as a sticker; which one to keep. */
  const [shot, setShot] = useState<{ plain: string; sticker?: string }>()
  const [style, setStyle] = useState<PhotoStyle>('sticker')
  const [breed, setBreed] = useState('')
  const [notSure, setNotSure] = useState(false)
  const [birthDate, setBirthDate] = useState('')
  const [noDate, setNoDate] = useState(false)
  const [years, setYears] = useState('')
  const [months, setMonths] = useState('')
  const [weight, setWeight] = useState('')
  const [unit, setUnit] = useState<WeightUnit>('lb')
  const [saved, setSaved] = useState<Pet>()
  const [savedWeight, setSavedWeight] = useState(0)
  const [sharing, setSharing] = useState(false)
  const [cutting, setCutting] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  /** A picked photo: on the iPhone the pet is cut out of the background (lib/photo); elsewhere the plain photo. */
  const pick = async (file?: File) => {
    if (!file) return
    setCutting(true)
    try {
      const p = await petPhoto(file)
      setShot(p)
      // A pet cut by the photo's edge starts on Photo (COMPONENTS §46)
      setStyle(p.clipped ? 'photo' : 'sticker')
    } finally {
      setCutting(false)
    }
  }

  const photo = shot && (style === 'sticker' && shot.sticker ? shot.sticker : shot.plain)
  const flow: Step[] = ['species', 'photo', 'name', 'breed', 'birthday', ...(species && !getsWeighed(species) ? [] : (['weight'] as Step[]))]
  const index = flow.indexOf(step)
  const last = index === flow.length - 1
  const pet: Pet = { id: saved?.id ?? 'new-pet', name: name.trim() || 'Your pet', species: species ?? 'other', color, photo, weightUnit: unit, allergies: [] }
  const petName = name.trim()
  // The age in months, from both fields ("1" year and "6" months, or just "0.5" years)
  const ageMonths = Math.round((parseFloat(years.replace(',', '.')) || 0) * 12) + (parseInt(months, 10) || 0)

  const pickSpecies = (s: Species) => {
    setSpecies(s)
    setColor(pickPetColor(s, pets))
    setUnit(weightUnits(s)[0])
    setBreed('')
    setNotSure(false)
  }

  const save = (skipWeight = false) => {
    const final: Pet = {
      ...pet,
      id: newId('pet'),
      name: petName,
      breed: notSure ? undefined : breed.trim() || undefined,
      // Without the exact date, an approximate age gives an approximate birthday (so the age keeps counting)
      birthDate: noDate ? (ageMonths > 0 ? addMonths(today(), -ageMonths) : undefined) : birthDate || undefined,
      birthApprox: noDate && ageMonths > 0 ? true : undefined,
    }
    addPet(final)
    const value = skipWeight || step !== 'weight' ? 0 : parseFloat(weight.replace(',', '.'))
    if (value > 0) addRecord({ id: newId('rec'), petId: final.id, type: 'weight', date: today(), time: nowTime(), title: 'Weight', value })
    setSaved(final)
    setSavedWeight(value > 0 ? value : 0)
    setStep('done')
  }

  const next = () => (last ? save() : setStep(flow[index + 1]))
  const back = () => (index > 0 ? setStep(flow[index - 1]) : navigate(-1))
  // Pets, with the new pet on top, glowing once
  const finish = () => navigate('/pets', { replace: true, state: { added: saved!.id } })

  // The last step: Welcome to the pack — the pet's Pack card, to share or keep (decided Nov 30)
  if (step === 'done' && saved) {
    const { subtitle, stats } = packCardFacts(saved, pets, savedWeight)
    const share = async () => {
      if (sharing) return
      setSharing(true)
      try {
        await sharePackCard(saved, subtitle, stats)
      } finally {
        setSharing(false)
      }
    }
    return (
      <StackScreen
        title="Add your pet"
        back={false}
        withTabBar={false}
        footer={
          <div className="flex flex-col gap-12">
            <Button full size="large" variant="secondary" icon="share" loading={sharing} onClick={share}>
              Share card
            </Button>
            <Button full size="large" onClick={finish}>
              Done
            </Button>
          </div>
        }
      >
        <div className="flex flex-col items-center gap-24 pt-24 pb-24">
          <h2 className="text-center font-display text-title font-medium text-balance">Welcome to the pack, {saved.name}!</h2>
          <PackCard pet={saved} subtitle={subtitle} stats={stats} animated />
        </div>
      </StackScreen>
    )
  }

  const canGoOn = step === 'species' ? Boolean(species) : step === 'name' ? Boolean(petName) : step === 'birthday' ? noDate || Boolean(birthDate) : true
  const optional = step === 'breed' || step === 'weight'
  const popular = species ? (POPULAR_BREEDS[species] ?? []) : []
  const isFish = species === 'fish'

  return (
    <StackScreen
      title="Add your pet"
      withTabBar={false}
      onBack={back}
      footer={
        step === 'photo' ? (
          // The photo step: take one or pick one (or skip); with a photo, go on or take another
          <div className="flex flex-col items-center">
            {photo ? (
              <>
                <Button full size="large" onClick={() => next()}>
                  Next
                </Button>
                <button
                  type="button"
                  onClick={() => setShot(undefined)}
                  className="press min-h-control-44 rounded-full px-16 text-body-s font-medium text-accent-on-subtle"
                >
                  Retake
                </button>
              </>
            ) : (
              <>
                <Button full size="large" icon="camera" loading={cutting} onClick={() => cameraInput.current?.click()}>
                  Take photo
                </Button>
                <button type="button" disabled={cutting} onClick={() => void openLibrary(photoInput.current, (f) => void pick(f))} className="press min-h-control-44 rounded-full px-16 text-body-s font-medium text-accent-on-subtle">
                  Choose from library
                </button>
                <button type="button" disabled={cutting} onClick={() => next()} className="press -mt-8 min-h-control-44 rounded-full px-16 text-body-s font-medium text-accent-on-subtle">
                  Skip
                </button>
              </>
            )}
          </div>
        ) : (
        <div className="flex flex-col items-center">
          {optional && (
            <button
              type="button"
              onClick={() => {
                if (step === 'breed') {
                  setBreed('')
                  setNotSure(false)
                }
                if (last) save(true)
                else setStep(flow[index + 1])
              }}
              className="press min-h-control-44 rounded-full px-16 text-body font-medium text-accent-on-subtle"
            >
              Skip
            </button>
          )}
          <Button full size="large" disabled={!canGoOn} onClick={() => next()}>
            {last ? 'Save pet' : 'Next'}
          </Button>
          <button type="button" onClick={() => openBoo('talk')} className="press min-h-control-44 rounded-full px-16 text-body-s font-medium text-accent-on-subtle">
            Or just tell Boo
          </button>
        </div>
        )
      }
    >
      {/* Figma: Progress, Heading, Body — 16 apart; the blocks inside a step's Body are 24 apart */}
      <div className="mt-16 flex flex-col gap-16">
        <StepBar steps={flow.length} current={index + 1} />

        {step === 'species' && (
          <>
            <Question title="Who's joining the family?" sub="Pick one. You can add more pets later." />
            <div className="flex flex-col gap-24">
              <div role="radiogroup" aria-label="Species" className="grid grid-cols-4 gap-8">
                {SPECIES.map((s) => (
                  <SpeciesTile key={s} species={s} label={speciesLabel(s)} color={SPECIES_COLOR[s]} selected={s === species} onSelect={() => pickSpecies(s)} />
                ))}
              </div>
            </div>
          </>
        )}

        {/* The two pickers: the camera, and the photo library (also used by the name step's avatar) */}
        <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void pick(f) }} />
        <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void pick(f) }} />

        {step === 'photo' && (
          <>
            <Question title="Got a photo?" sub={!photo ? 'We’ll turn your photo into a sticker.' : shot?.sticker ? 'Background removed. Looks good?' : undefined} />
            {shot?.sticker ? (
              // Two versions of the photo: the owner keeps one
              <div className="mt-24">
                <PhotoStyleChoice sticker={shot.sticker} photo={shot.plain} value={style} onChange={setStyle} />
              </div>
            ) : (
              <div className="mt-24 flex justify-center">
                <PetAvatar pet={pet} size="photo" color={color} onAddPhoto={photo || cutting ? undefined : () => cameraInput.current?.click()} />
              </div>
            )}
          </>
        )}

        {step === 'name' && (
          <>
            <Question title="What's their name?" />
            <div className="flex flex-col gap-24">
              <div className="mt-8 flex flex-col items-center gap-12">
                <PetAvatar pet={pet} size="hero" color={color} onAddPhoto={() => photoInput.current?.click()} />
                <button type="button" onClick={() => photoInput.current?.click()} className="press -my-12 min-h-control-44 rounded-full px-16 text-body-s font-medium text-accent-on-subtle">
                  {photo ? 'Change photo' : 'Add a photo'}
                </button>
              </div>
              <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
              <Card className="p-16">
                <p className="mb-8 text-caption font-medium text-text-secondary">Color</p>
                <ColorSwatches
                  label="Color"
                  value={color}
                  onChange={(c) => c !== 'none' && setColor(c)}
                />
              </Card>
            </div>
          </>
        )}

        {step === 'breed' && (
          <>
            <Question title={isFish ? 'What kind of fish?' : 'Do you know the breed?'} sub="Optional. You can change it later." />
            <div className="flex flex-col gap-24">
              {!popular.length || species === 'dog' ? (
                <TextField label="Breed" placeholder="Search breeds" value={notSure ? '' : breed} onChange={(e) => { setBreed(e.target.value); setNotSure(false) }} autoComplete="off" />
              ) : null}
              <div className="flex flex-col gap-8">
                {species === 'dog' && <p className="text-caption text-text-secondary">Popular</p>}
                <div role="radiogroup" aria-label={isFish ? 'Kind of fish' : 'Breed'} className="flex flex-wrap gap-8">
                  {popular
                    .filter((b) => species !== 'dog' || !breed || notSure || popular.includes(breed) || b.toLowerCase().includes(breed.toLowerCase()))
                    .map((b) => (
                      <Chip key={b} role="radio" active={!notSure && breed === b} onClick={() => { setBreed(b); setNotSure(false) }}>
                        {b}
                      </Chip>
                    ))}
                  <Chip role="radio" active={notSure} onClick={() => { setNotSure(true); setBreed('') }}>
                    {NOT_SURE}
                  </Chip>
                </div>
              </div>
            </div>
          </>
        )}

        {step === 'birthday' && (
          <>
            <Question title={`When was ${petName} born?`} />
            <div className="flex flex-col gap-24">
              <div className="flex flex-col gap-8">
                <TextField label="Date of birth" type="date" max={today()} value={noDate ? '' : birthDate} disabled={noDate} onChange={(e) => setBirthDate(e.target.value)} />
                <label className="-ml-12 flex items-center gap-4 text-body text-text-primary">
                  <Checkbox shape="square" checked={noDate} label="I don't know the exact date" onChange={setNoDate} />
                  <span aria-hidden="true">I don't know the exact date</span>
                </label>
                <p className="text-caption text-text-secondary">If unsure, Boo asks for an approximate age instead.</p>
                {noDate && (
                  // Years and months: a young or short-lived pet's age is in months (§61)
                  <div className="grid grid-cols-2 gap-12">
                    <TextField label="Age in years" inputMode="decimal" value={years} onChange={(e) => setYears(e.target.value)} autoComplete="off" />
                    <TextField label="Months" inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} autoComplete="off" />
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {step === 'weight' && species && (
          <>
            <Question title={`How much does ${petName} weigh?`} sub={unit === 'g' || unit === 'oz' ? 'Optional. Small pets are weighed in grams.' : 'Optional. Helps Boo track changes.'} />
            <div className="flex flex-col gap-24">
              <div className="flex flex-col gap-12">
                <TextField label="Weight" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} autoComplete="off" />
                <div role="radiogroup" aria-label="Unit" className="flex gap-8">
                  {weightUnits(species).map((u) => (
                    <Chip key={u} role="radio" active={unit === u} onClick={() => setUnit(u)}>
                      {u}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </StackScreen>
  )
}

/** The step's question (SB/Title) with an optional grey line under it. */
function Question({ title, sub }: { title: string; sub?: string }) {
  return (
    // Figma "Heading": 8 on top, the title, 6, the line under it
    <div className="flex flex-col gap-6 pt-8">
      <h2 className="font-display text-title font-medium">{title}</h2>
      {sub && <p className="text-body-s text-text-secondary">{sub}</p>}
    </div>
  )
}
