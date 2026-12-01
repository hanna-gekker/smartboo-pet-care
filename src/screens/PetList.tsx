import { useLocation, useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { IconButton } from '../components/IconButton'
import { ListRow } from '../components/ListRow'
import { useApp } from '../data/useApp'
import { ageShort } from '../lib/dates'
import { speciesLabel } from '../lib/species'
import { lastEvent } from '../lib/records'
import { petStatus } from '../lib/tasks'

/** Figma "11 · Pets": the title (the tab's own name, "Pets"; "Your pack" is the block on Today) with a + button (the only way to add a pet by hand), the pet list with a status
 *  on the right. Newest pet first; the one just added (Add your pet → Done) glows once. */
export function PetList() {
  const navigate = useNavigate()
  const { pets, tasks, records } = useApp()
  const addPet = () => navigate('/pets/new')
  const added = (useLocation().state as { added?: string } | null)?.added

  const rows = [...pets].reverse().map((p) => ({ pet: p, status: petStatus(tasks, p.id) }))
  const due = rows.filter((r) => r.status.due).length
  const caption = [
    `${pets.length} pet${pets.length === 1 ? '' : 's'}`,
    due > 0 && `${due} ${due === 1 ? 'has' : 'have'} something due`,
  ]
    .filter(Boolean)
    .join(' · ')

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

      <Card variant="list" className="overflow-hidden">
        {rows.map(({ pet, status }) => (
          <div key={pet.id} className={pet.id === added ? 'row-new' : undefined}>
            <ListRow
              pet={pet}
              title={pet.name}
              subtitle={<span className="block truncate">{[pet.breed || speciesLabel(pet.species), ageShort(pet.birthDate)].filter(Boolean).join(' · ')}</span>}
              // The last thing filed for the pet, on its own line: "3 weeks ago · Vet visit"
              note={lastEvent(records, pet)}
              value={<span className={status.overdue ? 'text-status-waiting-text' : undefined}>{status.label}</span>}
              trailing="chevron"
              onClick={() => navigate(`/pets/${pet.id}`)}
            />
          </div>
        ))}
      </Card>
    </div>
  )
}
