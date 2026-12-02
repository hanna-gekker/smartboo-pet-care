import { useLocation, useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { IconButton } from '../components/IconButton'
import { ListRow } from '../components/ListRow'
import { PetCard, type PetCardSize } from '../components/PetCard'
import { useApp } from '../data/useApp'
import type { Pet, PetRecord } from '../data/types'
import { ageShort } from '../lib/dates'
import { petColor } from '../lib/petColors'
import { lastEvent } from '../lib/records'
import { speciesLabel } from '../lib/species'
import { petStatus } from '../lib/tasks'

/** The latest weight on file, "24 lb". */
function weightOf(records: PetRecord[], pet: Pet): string | undefined {
  const w = records.filter((r) => r.petId === pet.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0]
  return w ? `${w.value} ${pet.weightUnit}` : undefined
}

/** Figma "Pets · pet cards FINAL" (COMPONENTS §46): the title with a + button (the only way to add a pet by hand) and
 *  the pets as cards that show the pet itself. One pet → the hero card with an "Add a pet" row under it; two or three
 *  → big cards; four or more → compact rows. Newest pet first; the one just added (Add your pet → Done) glows once. */
export function PetList() {
  const navigate = useNavigate()
  const { pets, tasks, records } = useApp()
  const addPet = () => navigate('/pets/new')
  const added = (useLocation().state as { added?: string } | null)?.added

  const rows = [...pets].reverse().map((p) => ({ pet: p, status: petStatus(tasks, p.id) }))
  const due = rows.filter((r) => r.status.due).length
  const caption = [`${pets.length} pet${pets.length === 1 ? '' : 's'}`, due > 0 && `${due} ${due === 1 ? 'has' : 'have'} something due`].filter(Boolean).join(' · ')
  const size: PetCardSize = pets.length === 1 ? 'hero' : pets.length <= 3 ? 'big' : 'compact'

  return (
    <div className="pt-safe min-h-dvh px-16 pb-tab-bar-room">
      {/* Figma "Screen title": caption over the title, the + button on the baseline */}
      <header className="flex items-end gap-8 pt-32 pb-16">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="text-body-s text-text-secondary">{caption}</p>
          <h1 className="font-display text-display font-medium">Pets</h1>
        </div>
        <IconButton variant="primary" icon="plus" label="Add a pet" onClick={addPet} className="-mr-2 -mb-2" />
      </header>

      <ul className={`flex flex-col ${size === 'compact' ? 'gap-12' : 'gap-16'}`}>
        {rows.map(({ pet, status }) => {
          const weight = weightOf(records, pet)
          const meta = [pet.breed || speciesLabel(pet.species), ageShort(pet.birthDate), size !== 'compact' && weight].filter(Boolean).join(' · ')
          // "12 days ago · Started Apoquel" → when over what (hero only)
          const ev = size === 'hero' ? lastEvent(records, pet) : undefined
          const cut = ev?.indexOf(' · ') ?? -1
          return (
            <li key={pet.id}>
              <PetCard
                pet={pet}
                color={petColor(pet, pets)}
                size={size}
                meta={meta}
                nextUp={{ label: status.label, overdue: status.overdue }}
                last={ev && cut > 0 ? { when: ev.slice(0, cut), what: ev.slice(cut + 3) } : undefined}
                isNew={pet.id === added}
                onClick={() => navigate(`/pets/${pet.id}`)}
              />
            </li>
          )
        })}
      </ul>

      {size === 'hero' && (
        <Card variant="dashed" className="mt-16 overflow-hidden">
          <ListRow title="Add a pet" icon="plus" iconTone="soft" trailing="chevron" onClick={addPet} />
        </Card>
      )}
    </div>
  )
}
