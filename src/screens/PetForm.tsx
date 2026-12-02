import { useRef, useState, type ChangeEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ColorSwatches } from '../components/ColorSwatches'
import { ListRow } from '../components/ListRow'
import { PetAvatar } from '../components/PetAvatar'
import { PhotoStyleChoice, type PhotoStyle } from '../components/PhotoStyleChoice'
import { TextField } from '../components/TextField'
import { StackScreen } from '../components/ui'
import { newId, petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { Pet, Species, Vet } from '../data/types'
import { today } from '../lib/dates'
import { petColor } from '../lib/petColors'
import { petPhoto } from '../lib/photo'
import { SPECIES, speciesLabel } from '../lib/species'
import { weightUnits } from '../lib/weight'

/** Add your pet (new) or Edit profile (existing). */
export function PetForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pets, settings, addPet, updatePet, removePet, restore } = useApp()
  const showToast = useUi((s) => s.showToast)
  const existing = id ? petById(pets, id) : undefined
  const isFirst = pets.length === 0

  // Back from "Add a vet…": the edits made before leaving are still here, and the new vet is picked
  const draft = (useLocation().state as { draft?: { pet: Pet; allergies: string; vets: number } } | null)?.draft
  const addedVet = draft && (settings.vets?.length ?? 0) > draft.vets ? settings.vets!.at(-1) : undefined
  const [pet, setPet] = useState<Pet>(
    draft ? { ...draft.pet, vet: addedVet ?? draft.pet.vet } : (existing ?? { id: newId('pet'), name: '', species: 'dog', breed: '', birthDate: '', weightUnit: 'kg', allergies: [] }),
  )
  const [allergies, setAllergies] = useState(draft?.allergies ?? pet.allergies.join(', '))
  const photoInput = useRef<HTMLInputElement>(null)
  /** A picked photo the pet could be cut out of: Sticker or Photo is chosen in a sheet. */
  const [shot, setShot] = useState<{ plain: string; sticker: string; style: PhotoStyle }>()
  const set = (patch: Partial<Pet>) => setPet((p) => ({ ...p, ...patch }))
  const routineCount = existing ? (petById(pets, existing.id)?.routine?.length ?? 0) : 0

  const save = () => {
    const final: Pet = {
      ...pet,
      name: pet.name.trim(),
      // An edit keeps the unit the weights were logged in
      weightUnit: existing ? pet.weightUnit : weightUnits(pet.species)[0],
      allergies: allergies.split(',').map((a) => a.trim()).filter(Boolean),
      careNotes: pet.careNotes?.trim() || undefined,
      // The routine is edited on its own screen and saved there: keep what is stored now
      routine: existing ? petById(useApp.getState().pets, existing.id)?.routine : pet.routine,
    }
    if (existing) {
      updatePet(existing.id, final)
      navigate(-1)
    } else {
      addPet(final)
      navigate(isFirst ? '/' : `/pets/${final.id}`, { replace: true })
    }
  }

  // Vet: one of your vets (from the pets and Settings), or none; "Add a vet…" opens Settings → Add a vet
  const allVets = [...new Map([...pets.map((p) => p.vet), ...(settings.vets ?? [])].filter((v): v is Vet => !!v?.name).map((v) => [v.name, v])).values()]
  const vetLabel = (v: Vet) => [v.name, v.clinic].filter(Boolean).join(' · ')

  return (
    <StackScreen title={existing ? `Edit ${existing.name}` : 'Add your pet'} withTabBar={false}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
        className="mt-16 flex flex-col gap-16"
      >
        <button type="button" onClick={() => photoInput.current?.click()} className="press mx-auto flex flex-col items-center gap-8 rounded-24">
          <PetAvatar pet={pet.name ? pet : undefined} size="hero" color={pet.color ?? (existing ? petColor(existing, pets) : undefined)} />
          <span className="text-body font-medium text-accent-primary">{pet.photo ? 'Change photo' : 'Add a photo'}</span>
        </button>
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            // On the iPhone the pet is also cut out of the background (lib/photo): the owner picks one
            const p = await petPhoto(file)
            if (p.sticker) setShot({ plain: p.plain, sticker: p.sticker, style: p.clipped ? 'photo' : 'sticker' })
            else set({ photo: p.plain })
          }}
        />
        <BottomSheet open={!!shot} onClose={() => setShot(undefined)} label="Got a photo?">
          {shot && (
            <div className="flex flex-col gap-16 pb-24">
              <h2 className="font-display text-title font-medium">Got a photo?</h2>
              <PhotoStyleChoice sticker={shot.sticker} photo={shot.plain} value={shot.style} onChange={(style) => setShot({ ...shot, style })} />
              <Button
                full
                size="large"
                onClick={() => {
                  set({ photo: shot.style === 'sticker' ? shot.sticker : shot.plain })
                  setShot(undefined)
                }}
              >
                Done
              </Button>
            </div>
          )}
        </BottomSheet>

        {/* Figma 14: the frame colour on its own card */}
        <Card>
          <p className="mb-8 text-caption font-medium text-text-secondary">Frame colour</p>
          <ColorSwatches
            label="Frame colour"
            value={pet.color ?? (existing ? petColor(existing, pets) : 'ocean')}
            onChange={(c) => c !== 'none' && set({ color: c, noFrame: undefined })}
          />
        </Card>

        {/* Three groups, each a card with its own heading, instead of one long list of nine fields */}
        <Card className="flex flex-col gap-8">
          <h2 className="text-body font-medium text-text-primary">About</h2>
          <TextField label="Name" required value={pet.name} onChange={(e) => set({ name: e.target.value })} placeholder="Rocky" autoComplete="off" />
          <TextField
            label="Species"
            value={pet.species}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => set({ species: e.target.value as Species })}
            options={SPECIES.map((s) => ({ value: s, label: speciesLabel(s) }))}
          />
          <TextField label="Breed" value={pet.breed ?? ''} onChange={(e) => set({ breed: e.target.value })} placeholder="Beagle" />
          <TextField label="Date of birth" type="date" max={today()} trailingIcon="calendar" value={pet.birthDate ?? ''} onChange={(e) => set({ birthDate: e.target.value, birthApprox: undefined })} />
          {existing && <TextField label="Microchip" value={pet.microchip ?? ''} onChange={(e) => set({ microchip: e.target.value })} />}
        </Card>

        {existing && (
          <>
            <Card className="flex flex-col gap-8">
              <h2 className="text-body font-medium text-text-primary">Health</h2>
              <TextField
                label="Vet"
                value={pet.vet?.name ?? ''}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  if (e.target.value === '+add') {
                    // Keep what was typed so far with this screen, then go and add the vet
                    navigate('.', { replace: true, state: { draft: { pet, allergies, vets: settings.vets?.length ?? 0 } } })
                    navigate('/settings/vet')
                  } else set({ vet: allVets.find((v) => v.name === e.target.value) })
                }}
                options={[{ value: '', label: '—' }, ...allVets.map((v) => ({ value: v.name, label: vetLabel(v) })), { value: '+add', label: 'Add a vet…' }]}
              />
              <TextField label="Insurance" value={pet.insurance ?? ''} onChange={(e) => set({ insurance: e.target.value })} />
              <TextField label="Allergies" hint="Separate with commas" value={allergies} onChange={(e) => setAllergies(e.target.value)} />
            </Card>

            <Card className="flex flex-col gap-8">
              <h2 className="text-body font-medium text-text-primary">Care</h2>
              <TextField multiline label="Care notes" value={pet.careNotes ?? ''} onChange={(e) => set({ careNotes: e.target.value })} />
              <ListRow
                title="Daily routine"
                subtitle={routineCount ? `${routineCount} ${routineCount === 1 ? 'thing' : 'things'} a day` : 'Meals, walks… for the care sheet'}
                trailing="chevron"
                onClick={() => {
                  // Keep what was typed so far with this screen, then open the routine
                  navigate('.', { replace: true, state: { draft: { pet, allergies, vets: settings.vets?.length ?? 0 } } })
                  navigate(`/pets/${existing.id}/routine`)
                }}
              />
            </Card>
          </>
        )}

        <Button type="submit" full size="large" disabled={!pet.name.trim()}>
          {existing ? 'Save' : `Add ${pet.name.trim() || 'pet'}`}
        </Button>
        {existing && (
          <Button
            full
            variant="ghost"
            onClick={() => {
              // Everything filed for the pet goes with it; Undo puts it all back
              const { pets, records, vaccines, meds, tasks, documents } = useApp.getState()
              removePet(existing.id)
              showToast(`${existing.name} deleted`, () => restore({ pets, records, vaccines, meds, tasks, documents }))
              navigate('/pets', { replace: true })
            }}
          >
            Delete {existing.name}
          </Button>
        )}
        {!existing && <p className="text-center text-body-s text-text-secondary">Papers can come later — just hand them to Boo.</p>}
      </form>
    </StackScreen>
  )
}
