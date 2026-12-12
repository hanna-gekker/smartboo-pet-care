import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { AttentionCard } from '../components/AttentionCard'
import { BooBubble } from '../components/BooBubble'
import { BottomSheet } from '../components/BottomSheet'
import { BooHint } from '../components/BooHint'
import { Icon } from '../components/Icon'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ListRow } from '../components/ListRow'
import { PackCard } from '../components/PackCard'
import { PetAvatar } from '../components/PetAvatar'
import { TextField } from '../components/TextField'
import { Chip, QuickAdd, SectionTitle, StackScreen, TextLink } from '../components/ui'
import { petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { PetRecord, RecordType } from '../data/types'
import { ageLong, daysBetween, formatDay, today } from '../lib/dates'
import { formatUsd, spentInYear } from '../lib/money'
import { packCardFacts, sharePackCard } from '../lib/packCard'
import { petColor } from '../lib/petColors'
import { currentVaccines, vaccineSummary } from '../lib/vaccines'
import { recordIcon } from '../lib/records'
import { oftenText } from '../lib/meds'
import { SETS } from '../lib/shareRecord'
import { ActionTile } from '../components/ActionTile'
import { RecordDetail } from './RecordDetail'
import { TaskDetail } from './TaskDetail'
import { TaskRow } from '../components/TaskRow'
import { collapseDoses, isOpen, rowDetail, taskMeta, taskState } from '../lib/tasks'
import { asksAboutShots, getsVaccines, speciesLabel } from '../lib/species'

// `expense` shows everything with an amount: invoices Boo read and expenses added by hand
const filters: { key: 'all' | RecordType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'health', label: 'Health' },
  { key: 'meds', label: 'Meds' },
  { key: 'vaccine', label: 'Vaccines' },
  { key: 'weight', label: 'Weight' },
  { key: 'document', label: 'Documents' },
  { key: 'expense', label: 'Expenses' },
]



export function PetFolder() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  /** Opened from elsewhere on one kind of history (the care sheet's Meds now → "meds"). */
  const openOn = (useLocation().state as { history?: RecordType } | null)?.history
  const { pets, records, vaccines, meds, documents, tasks, toggleTask } = useApp()
  const [filter, setFilter] = useState<'all' | RecordType>(openOn ?? 'all')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [openRecord, setOpenRecord] = useState<string | null>(null)
  const [openTask, setOpenTask] = useState<string | null>(null)
  const [packOpen, setPackOpen] = useState(false)
  const [sharing, setSharing] = useState(false)
  const openBoo = useUi((s) => s.openBoo)
  const historyRef = useRef<HTMLDivElement>(null)
  const pet = petById(pets, id)
  useEffect(() => {
    if (openOn) historyRef.current?.scrollIntoView({ block: 'start' })
  }, [openOn])

  if (!pet) {
    return (
      <StackScreen title="Pet">
        <p className="mt-32 text-center text-text-secondary">This pet isn’t here anymore.</p>
      </StackScreen>
    )
  }

  const t = today()
  const petVax = currentVaccines(vaccines, pet.id)
  const vax = vaccineSummary(petVax, t)
  const medsNow = meds.filter((m) => m.petId === pet.id && (!m.until || m.until >= t))
  const weights = records.filter((r) => r.petId === pet.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => a.date.localeCompare(b.date))
  const lastWeight = weights.at(-1)
  const weightText = (v: number) => `${v} ${pet.weightUnit}`
  const spent = spentInYear(records, pet.id, t.slice(0, 4))
  const claim = tasks.filter((x) => x.petId === pet.id && x.kind === 'insurance' && !x.doneAt && !x.skippedAt).sort((a, b) => a.date.localeCompare(b.date))[0]
  // Mark done on the Attention card: the overdue vaccine tasks (as Done on Today)
  // Coming up (Dec 1): this pet's open tasks — reminders, vaccines, meds — overdue first, then by date. Daily chores
  // (feeding) stay in Schedule. A repeating task shows once, on its next date, with "Every month" in its line.
  const doses = collapseDoses(
    tasks.filter((x) => x.petId === pet.id && x.kind !== 'chore' && isOpen(x, t)).sort((a, b) => (a.date + (a.time ?? '99')).localeCompare(b.date + (b.time ?? '99'))),
    t,
  )
  const comingUp = doses.tasks
  const routineCount = pet.routine?.length ?? 0
  const overdueVaxTasks = tasks.filter((x) => x.petId === pet.id && x.kind === 'vaccine' && !x.doneAt && !x.skippedAt && x.date < t)
  const callVet = pet.vet
    ? () => {
        window.location.href = `tel:${pet.vet!.phone}`
      }
    : undefined
  // A new pet (Figma "Empty · Pet folder · new pet"): no records, vaccines or meds yet
  const allRecords = records.filter((r) => r.petId === pet.id)
  const isNew = allRecords.length === 0 && petVax.length === 0 && medsNow.length === 0
  const showHistory = (f: RecordType) => {
    setFilter(f)
    historyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The Pack card from Add your pet, opened again from the photo: the same facts, with the latest weight
  const pack = packCardFacts(pet, pets, lastWeight?.value)
  const sharePack = async () => {
    if (sharing) return
    setSharing(true)
    try {
      await sharePackCard(pet, pack.subtitle, pack.stats)
    } finally {
      setSharing(false)
    }
  }

  const history = records
    .filter((r) => r.petId === pet.id)
    .filter((r) => filter === 'all' || (filter === 'expense' ? r.amount !== undefined : r.type === filter))
    .filter((r) => !query || `${r.title} ${r.detail ?? ''}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? ''))

  return (
    // Edit sits in the nav bar, so it is at hand without scrolling to Profile at the bottom
    <StackScreen title="" right={<TextLink onClick={() => navigate(`/pets/${pet.id}/edit`)}>Edit</TextLink>}>
      {/* Header: the photo, the name and a line of facts */}
      <div className="mt-16 flex flex-col items-center text-center">
        {/* The photo opens the pet's Pack card. The button sits under the avatar, so the add-photo badge on top of
            it stays its own button (a button can't hold another one) */}
        <div className="relative">
          <button
            type="button"
            aria-label={`${pet.name}’s pack card`}
            onClick={() => setPackOpen(true)}
            className="press absolute inset-0 rounded-full"
          />
          <span className="pointer-events-none block [&_button]:pointer-events-auto">
            <PetAvatar pet={pet} size="hero" color={petColor(pet, pets)} onAddPhoto={pet.photo ? undefined : () => navigate(`/pets/${pet.id}/edit`)} />
          </span>
        </div>
        <h1 className="mt-8 font-display text-display font-medium">{pet.name}</h1>
        <p className="mt-8 text-body-s text-text-secondary">
          {[speciesLabel(pet.species), pet.breed, ageLong(pet.birthDate), lastWeight && weightText(lastWeight.value!)].filter(Boolean).join(' · ')}
        </p>
      </div>

      {/* Shown while the overdue vaccine tasks are open; Mark done closes them and files each vaccine as given today
          (data/useApp toggleTask); the next due date stays empty until a new paper comes in */}
      {vax.attention && overdueVaxTasks.length > 0 && (
        <div className="mt-16">
          <AttentionCard
            icon="syringe"
            title={vax.attention}
            detail={vax.attentionDetail}
            actions={
              <>
                {callVet && <Button onClick={callVet}>Book vet</Button>}
                <Button variant="secondary" onClick={() => overdueVaxTasks.forEach((x) => toggleTask(x.id))}>
                  Mark done
                </Button>
              </>
            }
          />
        </div>
      )}

      {/* Add by hand: compact chips (as in the Boo card on Today) under the Attention card, so the overdue card comes
          first after the header; the pet is already picked */}
      <div className="mt-24">
        <QuickAdd plain vaccine={getsVaccines(pet.species)} onAdd={(what) => openBoo('hand', '', { what, petId: pet.id })} />
      </div>

      {/* Share with: every record the owner may be asked for, named by who it is for and one tap away for this pet
          (it was one "Share records" button with a menu behind it) */}
      <SectionTitle>Share with</SectionTitle>
      <div role="group" aria-label="Share with" className="swipe-row -mx-16 -my-4 flex gap-8 px-16 py-4">
        {SETS.map((x) => (
          <ActionTile key={x.key} icon={x.icon} label={x.short} onClick={() => navigate(`/share?pet=${pet.id}&set=${x.key}`)} />
        ))}
      </div>

      {/* Coming up: everything still to do for this pet (the first five; See schedule for the rest) */}
      {comingUp.length > 0 && (
        <>
          <SectionTitle action={<TextLink onClick={() => navigate('/schedule')}>See schedule</TextLink>}>Coming up</SectionTitle>
          <Card variant="list" className="overflow-hidden">
            {comingUp.slice(0, 5).map((x) => (
              <TaskRow
                key={x.id}
                title={x.title}
                detail={rowDetail(x)}
                meta={taskMeta(x, undefined, { showDate: x.date !== t, alsoAt: doses.alsoAt[x.id] })}
                state={taskState(x)}
                pet={pet}
                onToggle={() => toggleTask(x.id)}
                onOpen={() => setOpenTask(x.id)}
              />
            ))}
          </Card>
        </>
      )}

      {/* Health: only the health facts (vaccines, meds, weight, allergies) */}
      <SectionTitle>Health</SectionTitle>
      {isNew && asksAboutShots(pet.species) ? (
        <BooHint
          actions={
            <Button icon="camera" onClick={() => openBoo('snap')}>
              Snap a vet paper
            </Button>
          }
        >
          I don’t know {pet.name}’s shots yet. Snap the last vet paper?
        </BooHint>
      ) : (
        <Card variant="list" className="overflow-hidden">
          {/* Vaccines: for the species that usually get them, or once one is filed (a hamster isn't asked, §61) */}
          {getsVaccines(pet.species) && (asksAboutShots(pet.species) || petVax.length > 0) && (
            <ListRow
              icon="syringe"
              label="Vaccines"
              title={petVax.length ? vax.line : 'Not known yet'}
              subtitle={vax.overdueLine && <span className="text-status-waiting-text">{vax.overdueLine}</span>}
              trailing="chevron"
              onClick={() => navigate(`/pets/${pet.id}/vaccines`)}
            />
          )}
          <ListRow
            icon="pill"
            label="Meds now"
            wrap
            // "Ear drops twice a day · Mon, Wed, Fri": the days, when it isn't every day
            title={
              medsNow.length
                ? // Each medicine on its own line
                  medsNow.map((m) => (
                    <span key={m.id} className="block">
                      {[`${m.name} ${m.dose}`, oftenText(m)].filter(Boolean).join(' · ')}
                    </span>
                  ))
                : 'None'
            }
            subtitle={medsNow.length === 1 ? courseLine(medsNow[0].start, medsNow[0].until, t) : undefined}
            trailing="chevron"
            onClick={() => showHistory('meds')}
          />
          {lastWeight && (
            <ListRow
              icon="weight"
              label="Weight"
              title={weightText(lastWeight.value!)}
              subtitle={weightChange(weights, pet.weightUnit)}
              value={<Sparkline values={weights.map((w) => w.value!)} />}
              trailing="chevron"
              onClick={() => showHistory('weight')}
            />
          )}
          <ListRow
            icon="shield-alert"
            label="Allergies"
            title={pet.allergies.length ? pet.allergies.join(', ') : 'None known'}
            trailing="chevron"
            onClick={() => navigate(`/pets/${pet.id}/edit`)}
          />
        </Card>
      )}

      {/* Care: what someone looking after the pet needs (both go into the Pet sitter care sheet) */}
      <SectionTitle>Care</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        <ListRow
          icon="paw"
          label="Care notes"
          title={pet.careNotes ? pet.careNotes.split('\n')[0] : <span className="text-accent-primary">Add</span>}
          trailing="chevron"
          onClick={() => navigate(`/pets/${pet.id}/edit`)}
        />
        <ListRow
          icon="calendar"
          label="Routine"
          title={routineCount ? `${routineCount} ${routineCount === 1 ? 'thing' : 'things'}` : <span className="text-accent-primary">Add</span>}
          trailing="chevron"
          onClick={() => navigate(`/pets/${pet.id}/routine`)}
        />
      </Card>

      {/* Vet and insurance: who to call and what it costs. With a claim to file, Insurance opens the claim pack */}
      {(pet.vet || pet.insurance || spent > 0) && (
        <>
          <SectionTitle>Vet and insurance</SectionTitle>
          <Card variant="list" className="overflow-hidden">
            {pet.vet && (
              <ListRow icon="stethoscope" label="Vet" title={pet.vet.name} subtitle={pet.vet.clinic} trailing={{ label: 'Call', icon: 'phone' }} href={`tel:${pet.vet.phone}`} />
            )}
            {pet.insurance && (
              <ListRow
                icon="file-text"
                label="Insurance"
                title={pet.insurance.split(' · ')[0]}
                subtitle={claim ? `${claim.title} · file by ${formatDay(claim.date)}` : undefined}
                trailing="chevron"
                onClick={() => navigate(claim ? `/share?pet=${pet.id}&set=claim` : `/pets/${pet.id}/edit`)}
              />
            )}
            {spent > 0 && <ListRow icon="bag" label="Spent this year" title={formatUsd(spent)} trailing="chevron" onClick={() => showHistory('expense')} />}
          </Card>
        </>
      )}

      {/* History */}
      <div ref={historyRef} className="scroll-mt-16">
        <SectionTitle action={allRecords.length > 0 && <TextLink onClick={() => setSearching((v) => !v)}>Search</TextLink>}>History</SectionTitle>
      </div>
      {allRecords.length === 0 ? (
        <Card className="py-24 text-center text-body-s text-text-secondary">Papers, weights and notes will show up here by date.</Card>
      ) : (
        <>
          {searching && (
            <TextField label="Search history" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search history" trailingIcon="search" className="mb-12" autoFocus />
          )}
          <div role="tablist" className="swipe-row -mx-16 -my-4 flex gap-8 px-16 py-4">
            {filters.map((f) => (
              <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label}
              </Chip>
            ))}
          </div>
          {history.length > 0 ? (
            <Card variant="list" className="mt-12 overflow-hidden">
              <ol>
                {history.map((r) => (
                  <HistoryItem
                    key={r.id}
                    record={r}
                    unit={pet.weightUnit}
                    clinic={documents.find((d) => d.id === r.documentId)?.clinic}
                    before={r.type === 'weight' ? weights.filter((w) => w.date < r.date).at(-1) : undefined}
                    onOpen={() => setOpenRecord(r.id)}
                  />
                ))}
              </ol>
            </Card>
          ) : query ? (
            /* Search with no results (Figma "Empty · Search"): Boo says so, one way back */
            <div className="mt-12">
              <BooBubble
                pose="reading"
                action={
                  <Button full size="large" variant="secondary" onClick={() => setQuery('')}>
                    Clear search
                  </Button>
                }
              >
                I couldn’t find “{query}” in {pet.name}’s records.
              </BooBubble>
            </div>
          ) : (
            <p className="py-32 text-center text-body text-text-secondary">Nothing here yet.</p>
          )}
        </>
      )}

      <RecordDetail recordId={openRecord} onClose={() => setOpenRecord(null)} />

      <TaskDetail taskId={openTask} onClose={() => setOpenTask(null)} />
      <BottomSheet open={packOpen} onClose={() => setPackOpen(false)} label={`${pet.name}’s pack card`}>
        <div className="flex flex-col gap-24 pt-8 pb-24">
          <PackCard pet={pet} subtitle={pack.subtitle} stats={pack.stats} animated />
          <div className="flex flex-col gap-12">
            <Button full size="large" variant="secondary" icon="share" loading={sharing} onClick={sharePack}>
              Share card
            </Button>
            <Button full size="large" onClick={() => setPackOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </BottomSheet>
    </StackScreen>
  )
}

/** "Day 12 of 30 · ends Nov 22" (Meds now), or "ends Nov 22" when the start isn't known. */
function courseLine(start: string | undefined, until: string | undefined, t: string): string | undefined {
  if (!until) return undefined
  const ends = `ends ${formatDay(until)}`
  if (!start) return ends
  return `Day ${daysBetween(start, t) + 1} of ${daysBetween(start, until) + 1} · ${ends}`
}

/** "↓ 0.4 lb since Sep" against the weight before the last one. */
function weightChange(weights: PetRecord[], unit: string): string | undefined {
  const [prev, last] = weights.slice(-2)
  if (!prev || !last) return undefined
  const diff = Math.round((last.value! - prev.value!) * 10) / 10
  const since = formatDay(prev.date, { month: 'short' })
  return diff === 0 ? `No change since ${since}` : `${diff < 0 ? '↓' : '↑'} ${Math.abs(diff)} ${unit} since ${since}`
}

/** Figma Summary row Trailing=Sparkline: a 56 × 24 line in accent/primary, 2px, with a dot on the latest weight. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Drawn in its own 56 × 24 space (not stretched), 3 in from the edges so the line and the dot aren't cut
  const xy = values.map((v, i) => [3 + (i / (values.length - 1)) * 50, max === min ? 12 : 21 - ((v - min) / (max - min)) * 18] as const)
  const [lx, ly] = xy[xy.length - 1]
  return (
    <svg viewBox="0 0 56 24" className="block h-icon-24 w-[56px] text-accent-primary" aria-hidden="true">
      <polyline points={xy.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3" fill="currentColor" />
    </svg>
  )
}

function HistoryItem({ record, unit, clinic, before, onOpen }: { record: PetRecord; unit: string; clinic?: string; before?: PetRecord; onOpen: () => void }) {
  // Figma "Timeline item": what it is, a grey line saying where it came from, the date on the right
  let title = record.title
  let line = record.detail
  if (record.type === 'weight') {
    title = `Weight · ${record.value} ${unit}`
    if (before) {
      const diff = Math.round((record.value! - before.value!) * 10) / 10
      line = `${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${Math.abs(diff)} ${unit} since ${formatDay(before.date, { month: 'short' })}`
    }
  } else if (record.type === 'expense') line = record.amount !== undefined ? `Expense · ${formatUsd(record.amount)}` : 'Expense'
  else if (record.type === 'document') line = ['Document', clinic, record.amount !== undefined && formatUsd(record.amount)].filter(Boolean).join(' · ')
  else if (!record.detail && record.documentId) line = [clinic, 'from vet paper'].filter(Boolean).join(' · ')
  else if (record.type === 'health' && !record.documentId && record.detail) line = `Health note · ${record.detail}`
  const sameYear = record.date.slice(0, 4) === today().slice(0, 4)
  return (
    <li>
      <button type="button" onClick={onOpen} className="focus-inset flex w-full gap-16 px-24 py-16 text-left active:bg-surface-subtle">
        <span className="chip-category flex size-control-40 shrink-0 items-center justify-center rounded-full text-icon-category-on-chip">
          <Icon name={recordIcon[record.type]} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-8">
            <p className="text-body font-medium">{title}</p>
            <span className="shrink-0 text-caption text-text-secondary">{formatDay(record.date, sameYear ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>
          {line && <p className="text-body-s text-text-secondary">{line}</p>}
        </div>
      </button>
    </li>
  )
}
