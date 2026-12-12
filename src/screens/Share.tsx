// Share records — Figma 15 "Who is it for?" → 16 "Which pets?" → 17 PDF preview → 17a the iOS share sheet.
// The preview and the PDF come from one builder (lib/shareRecord.ts), so what you see is what they get.

import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AttentionCard } from '../components/AttentionCard'
import { BooHint } from '../components/BooHint'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Checkbox } from '../components/Checkbox'
import { Icon } from '../components/Icon'
import { ListRow } from '../components/ListRow'
import { Logo } from '../components/Logo'
import { BottomSheet } from '../components/BottomSheet'
import { CarePetHeader } from '../components/CarePetHeader'
import { CareSheetBoo } from './CareSheetBoo'
import { ContactRow } from '../components/ContactRow'
import { DatesAway } from '../components/DatesAway'
import { PackingItemForm } from '../components/PackingItemForm'
import { PackingList } from '../components/PackingList'
import { RoutineCard } from '../components/RoutineCard'
import { RoutineItemForm } from '../components/RoutineItemForm'
import { RoutineList } from '../components/RoutineList'
import { PetAvatar } from '../components/PetAvatar'
import { SectionTitle, StackScreen, TextLink } from '../components/ui'
import { newId, useApp } from '../data/useApp'
import type { RoutineItem } from '../data/types'
import { petColor } from '../lib/petColors'
import { FROM_LABEL, packingIdeas, removePack, savePack, togglePack, type PackRow } from '../lib/packing'
import { ideasKind, routineIdeas } from '../lib/routine'
import { useUi } from '../data/useUi'
import { sharePdf } from '../lib/pdf'
import { buildCareSheet, MAX_DAYS, stayLabel, stripOf } from '../lib/careSheet'
import { shareCareSheet } from '../lib/careSheetPdf'
import { TextField } from '../components/TextField'
import { addDays, daysBetween, formatDay, today } from '../lib/dates'
import { formatUsd } from '../lib/money'
import { buildRecord, claimChecklist, claimVisits, petLine, SETS, type SetKey } from '../lib/shareRecord'
import { joinNames } from '../lib/vaccines'

export function Share() {
  const [params] = useSearchParams()
  const app = useApp()
  const showToast = useUi((s) => s.showToast)
  // Back from Edit (adding care notes): the same record and step are still here
  const kept = useLocation().state as { set?: SetKey; step?: 1 | 2 | 3; chosen?: string[]; stay?: { from: string; to: string }; /** From Boo: the words about a trip, to read on this pet's sheet */ trip?: { petIds: string[]; text: string } } | null
  // Opened from a pet's folder: that pet is already picked, so "Which pets?" is skipped (Back from the preview
  // still opens it, to add another pet)
  const fromPet = params.get('pet')
  // Opened for one purpose (a Share with tile in a pet's folder, Share on Vaccines → Boarding): "Who is it for?"
  // is skipped too
  const asked = SETS.find((x) => x.key === params.get('set'))?.key
  // The step this visit to Share started on: Back from it leaves Share (to the pet's folder), it doesn't walk
  // through the steps that were skipped
  const entry: 1 | 2 | 3 = asked ? (fromPet ? 3 : 2) : 1
  const [step, setStep] = useState<1 | 2 | 3>(kept?.step ?? entry)
  const [set, setSet] = useState<SetKey>(kept?.set ?? asked ?? 'boarding')
  const [chosen, setChosen] = useState<string[]>(kept?.chosen ?? (fromPet ? [fromPet] : []))
  const [making, setMaking] = useState(false)

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  const setInfo = SETS.find((s) => s.key === set)!
  // Keep the order of the pack, not the order of taps
  const picked = app.pets.filter((p) => chosen.includes(p.id)).map((p) => p.id)

  // Figma 16: an overdue vaccine on a boarding record gets a heads-up
  const overdueByPet = app.pets
    .filter((p) => picked.includes(p.id))
    .map((p) => ({ name: p.name, overdue: petLine(p, app).overdue }))
    .filter((x) => x.overdue.length > 0)
  const overdueCount = overdueByPet.reduce((n, x) => n + x.overdue.length, 0)
  // "Rocky's rabies & DHPP are overdue — the boarding may ask for proof." (a name in capitals stays as it is)
  const word = (v: string) => (/[A-Z]/.test(v.slice(1)) ? v : v.toLowerCase())
  const overdueNote = overdueByPet.length
    ? `${joinNames(overdueByPet.map((x) => `${x.name}’s ${joinNames(x.overdue.map(word))}`))} ${overdueCount === 1 ? 'is' : 'are'} overdue — the boarding may ask for proof.`
    : undefined

  // Insurance claim: one more choice before the preview — which visit (invoice) the claim is for
  const [visitId, setVisitId] = useState<string>()
  const visits = set === 'claim' ? claimVisits(picked, app) : []
  const visit = visits.find((v) => v.id === visitId)
  const pickingVisit = step === 3 && set === 'claim' && !visit

  // Pet sitter: the care sheet (COMPONENTS §50). The days away are optional: without them it is a plain instruction,
  // with them every row gets a box per day.
  // The dates are kept with the app's data until the trip is over, so they are still here on coming back (§56)
  const stay = app.settings.away
  const setStay = (away: { from: string; to: string } | undefined) => app.updateSettings({ away })
  const [datesOpen, setDatesOpen] = useState(false)
  // Told to Boo on another screen ("I'm away Dec 14 to 21…"): read once here, and not again on coming back
  const [trip] = useState(kept?.trip)
  // Several pets named: one pet's review after another
  const [tripAt, setTripAt] = useState(0)
  useEffect(() => {
    // (the address keeps its ?set=…&pet=…, so Back still leaves Share from here)
    if (kept?.trip) navigate({ search: window.location.search }, { replace: true, state: { set, step, chosen, stay } })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arriving
  }, [])
  const onSheet = step === 3 && set === 'sitter'
  const sheet = onSheet ? buildCareSheet(picked, stay?.from, stay?.to, app) : undefined
  // A routine item being added or changed, right on the sheet
  const [editing, setEditing] = useState<{ petId: string; item: RoutineItem; isNew: boolean }>()
  // A thing on the packing list being added or looked at (COMPONENTS §52)
  const [packing, setPacking] = useState<{ petId: string; row: PackRow; isNew: boolean }>()
  const setPack = (petId: string, change: (pet: (typeof app.pets)[number]) => NonNullable<(typeof app.pets)[number]['packing']>) => {
    const pet = app.pets.find((p) => p.id === petId)
    if (pet) app.updatePet(petId, { packing: change(pet) })
    setPacking(undefined)
  }
  const record = step === 3 && !pickingVisit && set !== 'sitter' ? buildRecord(set, picked, app, visit) : undefined
  const checklist = visit && claimChecklist(visit, app)
  const openBoo = useUi((s) => s.openBoo)
  const navigate = useNavigate()
  /** Leaves for another screen (Edit pet) and comes back to the same sheet. */
  const keepAndGo = (to: string, state?: unknown) => {
    navigate('.', { replace: true, state: { set, step, chosen, stay } })
    navigate(to, { state })
  }
  const saveItem = (petId: string, item: RoutineItem) => {
    const pet = app.pets.find((p) => p.id === petId)
    if (pet) app.updatePet(petId, { routine: [...(pet.routine ?? []).filter((x) => x.id !== item.id), item] })
    setEditing(undefined)
  }
  const removeItem = (petId: string, item: RoutineItem) => {
    const pet = app.pets.find((p) => p.id === petId)
    if (pet) app.updatePet(petId, { routine: (pet.routine ?? []).filter((x) => x.id !== item.id) })
    setEditing(undefined)
  }

  return (
    <StackScreen
      title={step === 1 ? 'Share records' : onSheet ? 'Care sheet' : step === 2 || pickingVisit ? setInfo.title : 'Preview'}
      withTabBar={false}
      onBack={
        step === 3 && visit
          ? () => setVisitId(undefined)
          : step > entry
              ? () => setStep((step - 1) as 1 | 2)
              : undefined
      }
      footer={
        step === 1 ? (
          <Button full size="large" onClick={() => setStep(fromPet && picked.length ? 3 : 2)}>
            {fromPet && picked.length ? `Make PDF · ${picked.length} ${picked.length === 1 ? 'pet' : 'pets'}` : 'Next · pick pets'}
          </Button>
        ) : step === 2 ? (
          <Button full size="large" disabled={!picked.length} onClick={() => setStep(3)}>
            {picked.length ? `Make PDF · ${picked.length} ${picked.length === 1 ? 'pet' : 'pets'}` : 'Make PDF'}
          </Button>
        ) : onSheet ? (
          <div className="flex flex-col gap-8">
            <Button
              full
              size="large"
              icon="share"
              loading={making}
              onClick={async () => {
                if (!sheet) return
                setMaking(true)
                try {
                  await shareCareSheet(sheet)
                } catch {
                  showToast('Couldn’t make the PDF. Try again.')
                } finally {
                  setMaking(false)
                }
              }}
            >
              Share PDF
            </Button>
          </div>
        ) : (
          record && (
            <div className="flex flex-col gap-8">
              <Button
                full
                size="large"
                icon="share"
                loading={making}
                onClick={async () => {
                  setMaking(true)
                  try {
                    const names = app.pets.filter((p) => picked.includes(p.id)).map((p) => p.name)
                    await sharePdf(record, `${names.join('-')} · ${record.title}.pdf`)
                  } catch {
                    showToast('Couldn’t make the PDF. Try again.')
                  } finally {
                    setMaking(false)
                  }
                }}
              >
                Share PDF
              </Button>
              <p className="text-center text-caption text-text-secondary">Opens the iOS share sheet — Mail, Messages, AirDrop…</p>
            </div>
          )
        )
      }
    >
      {step === 1 && (
        <>
          <h2 className="mt-16 font-display text-title font-medium">Who is it for?</h2>
          <Card variant="list" className="mt-16 overflow-hidden" role="radiogroup" aria-label="Who is it for?">
            {SETS.map((s) => (
              <ListRow key={s.key} icon={s.icon} iconTone="soft" title={s.title} subtitle={s.what} selected={s.key === set} onClick={() => setSet(s.key)} />
            ))}
          </Card>
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="mt-16 font-display text-title font-medium">Which pets?</h2>
          <Card variant="list" className="mt-16 overflow-hidden">
            {app.pets.map((p) => (
              <button
                key={p.id}
                type="button"
                role="checkbox"
                aria-checked={chosen.includes(p.id)}
                onClick={() => toggle(p.id)}
                className="press focus-inset flex w-full items-center gap-12 p-16 text-left active:bg-surface-subtle"
              >
                {/* Figma 16: laid out like a Task row — the 24 circle 18 from the edge, a 40 photo, 12 between */}
                <span className="mx-2">
                  <Checkbox shape="square" checked={chosen.includes(p.id)} />
                </span>
                <PetAvatar pet={p} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="text-body font-medium">{p.name}</span>
                  <span className="text-body-s text-text-secondary">{petLine(p, app).text}</span>
                </span>
              </button>
            ))}
          </Card>
          {set === 'boarding' && overdueNote && (
            <div className="mt-16">
              <AttentionCard title={overdueNote} />
            </div>
          )}
        </>
      )}

      {pickingVisit && (
        <>
          <h2 className="mt-16 font-display text-title font-medium">Which visit?</h2>
          {visits.length > 0 ? (
            <Card variant="list" className="mt-16 overflow-hidden">
              {visits.map((v) => (
                <ListRow
                  key={v.id}
                  icon="file-text"
                  iconTone="soft"
                  title={v.title}
                  subtitle={[app.pets.find((p) => p.id === v.petId)?.name, formatDay(v.date, { month: 'short', day: 'numeric', year: 'numeric' }), v.amount !== undefined && !v.title.includes('$') && formatUsd(v.amount)].filter(Boolean).join(' · ')}
                  trailing="chevron"
                  onClick={() => setVisitId(v.id)}
                />
              ))}
            </Card>
          ) : (
            // No invoice in the app yet: the claim starts with one
            <div className="mt-16">
              <BooHint
                actions={
                  <Button icon="camera" onClick={() => openBoo('snap')}>
                    Snap a vet paper
                  </Button>
                }
              >
                Not here yet. Snap it.
              </BooHint>
            </div>
          )}
        </>
      )}

      {/* The care sheet (Figma "Care sheet 2.0"): every pet's routine, meds and notes, then who to call */}
      {sheet && (
        <>
          {sheet.pets.map((p, n) => (
            <div key={p.pet.id}>
              <div className="mt-16">
                <CarePetHeader pet={p.pet} color={petColor(p.pet, app.pets)} meta={p.line} />
              </div>
              {n === 0 && (
                <div className="mt-16">
                  <DatesAway range={stay && stayLabel(stay.from, stay.to, false)} days={sheet.days.length || undefined} onOpen={() => setDatesOpen(true)} onClear={() => setStay(undefined)} />
                </div>
              )}

              <div className="mt-16">
                <CareSheetBoo pet={p.pet} onStay={setStay} start={trip?.petIds[tripAt] === p.pet.id ? trip.text : undefined} onStarted={() => setTripAt((n) => n + 1)} />
              </div>

              <SectionTitle action={p.packing.length > 0 ? <span className="text-caption text-text-secondary">{`${p.packing.filter((r) => r.packed).length} of ${p.packing.length} packed`}</span> : undefined}>Packing list</SectionTitle>
              <PackingList
                kind={ideasKind(p.pet)}
                rows={p.packing.map((r) => ({ id: r.id, title: r.title, from: r.from && FROM_LABEL[r.from], packed: r.packed }))}
                ideas={packingIdeas(p.pet.species, p.packing)}
                onToggle={(id) => setPack(p.pet.id, (pet) => togglePack(pet, p.packing.find((r) => r.id === id)!))}
                onOpen={(id) => setPacking({ petId: p.pet.id, row: p.packing.find((r) => r.id === id)!, isNew: false })}
                onAdd={(title) => (title ? setPack(p.pet.id, (pet) => savePack(pet, newId('pk'), title)) : setPacking({ petId: p.pet.id, row: { id: newId('pk'), title: '', packed: false }, isNew: true }))}
              />

              <SectionTitle>Routine</SectionTitle>
              <RoutineList
                petName={p.pet.name}
                kind={ideasKind(p.pet)}
                groups={p.groups.map((g) => ({ title: g.title, rows: g.rows.map((r, i) => ({ key: r.item?.id ?? `${g.title}-${i}`, when: r.when, title: r.title, detail: r.detail, photo: r.photo, item: r.item, days: sheet.days.length ? stripOf(sheet.days, r.on) : undefined })) }))}
                ideas={routineIdeas(p.pet.species, p.pet.routine)}
                onEdit={(item) => setEditing({ petId: p.pet.id, item, isNew: false })}
                onAdd={(title = '') => setEditing({ petId: p.pet.id, item: { id: newId('rt'), title }, isNew: true })}
                emptyExtra={
                  p.pet.careNotes?.trim() ? (
                    <BooHint
                      actions={
                        <Button variant="secondary" onClick={() => keepAndGo(`/pets/${p.pet.id}/routine`)}>
                          Fill it in
                        </Button>
                      }
                    >
                      I can fill this in from {p.pet.name}’s care notes. You’ll check it first.
                    </BooHint>
                  ) : undefined
                }
              />

              {p.meds.length > 0 && (
                <>
                  <SectionTitle>Meds now</SectionTitle>
                  <div className="flex flex-col gap-8">
                    {p.meds.map((m, i) => (
                      <RoutineCard key={`${m.title}-${i}`} icon="pill" when={m.when} title={m.title} detail={m.detail} days={sheet.days.length ? stripOf(sheet.days, m.on) : undefined} note={i === p.meds.length - 1 ? `Filled in from ${p.pet.name}’s meds.` : undefined} onClick={() => keepAndGo(`/pets/${p.pet.id}`, { history: 'meds' })} />
                    ))}
                  </div>
                </>
              )}

              <SectionTitle action={<TextLink onClick={() => keepAndGo(`/pets/${p.pet.id}/edit`)}>Edit</TextLink>}>Good to know</SectionTitle>
              {p.allergies.length || p.notes.length ? (
                <Card className="flex flex-col">
                  {p.allergies.length > 0 && (
                    <div className="flex flex-wrap gap-8 pb-12">
                      {p.allergies.map((a) => (
                        <span key={a} className="inline-flex items-center gap-6 rounded-full bg-status-waiting-bg px-12 py-6 text-body-s text-status-waiting-text ring-1 ring-status-waiting-border ring-inset">
                          <Icon name="alert-circle" size={16} className="shrink-0" />
                          Allergic to {a.toLowerCase()}
                        </span>
                      ))}
                    </div>
                  )}
                  {p.notes.map((l, i) => (
                    <p key={i} className={`py-12 text-body text-text-primary ${i > 0 || p.allergies.length ? 'border-t border-border-card' : ''} ${i === 0 && !p.allergies.length ? 'pt-0' : ''} last:pb-0`}>
                      {l}
                    </p>
                  ))}
                </Card>
              ) : (
                <Card variant="list" className="overflow-hidden">
                  <ListRow icon="plus" iconTone="soft" title="Add care notes" subtitle="Hiding spots, habits, what scares him. Anything a sitter should know." trailing="chevron" onClick={() => keepAndGo(`/pets/${p.pet.id}/edit`)} />
                </Card>
              )}
            </div>
          ))}

          {sheet.contacts.length > 0 && (
            <>
              <SectionTitle>If something’s wrong</SectionTitle>
              <Card variant="list" className="divide-y divide-border-card overflow-hidden">
                {sheet.contacts.map((c) => (
                  <ContactRow key={c.name} name={c.name} phone={c.phone} />
                ))}
              </Card>
            </>
          )}

          <BottomSheet open={!!editing} onClose={() => setEditing(undefined)} label="Routine item">
            {editing && <RoutineItemForm key={editing.item.id} item={editing.item} isNew={editing.isNew} onSave={(item) => saveItem(editing.petId, item)} onDelete={() => removeItem(editing.petId, editing.item)} />}
          </BottomSheet>
          <BottomSheet open={!!packing} onClose={() => setPacking(undefined)} label="Packing list item">
            {packing && (
              <PackingItemForm
                key={packing.row.id}
                title={packing.row.title}
                from={packing.row.from && FROM_LABEL[packing.row.from]}
                isNew={packing.isNew}
                onSave={(title) => setPack(packing.petId, (pet) => savePack(pet, packing.row.id, title))}
                onDelete={() => setPack(packing.petId, (pet) => removePack(pet, packing.row))}
              />
            )}
          </BottomSheet>
          <BottomSheet open={datesOpen} onClose={() => setDatesOpen(false)} label="When are you away?">
            {datesOpen && (
              <DatesForm
                stay={stay}
                onSave={(s) => {
                  setStay(s)
                  setDatesOpen(false)
                }}
              />
            )}
          </BottomSheet>
        </>
      )}

      {step === 3 && record && (
        <>
          {/* What goes into a claim, and what this pack already has. The app can't tell if an invoice is itemized or
              paid; it only says which papers are here. */}
          {checklist && (
            <Card className="mt-16 flex flex-col gap-12 p-24">
              <p className="text-body font-medium text-text-primary">What insurers usually ask for</p>
              <ul className="flex flex-col gap-12">
                {(
                  [
                    ['Itemized invoice', checklist.invoice, 'Not here yet. Snap it.'],
                    ['Records from this visit', checklist.records, 'Ask your vet for the visit notes, then snap them.'],
                  ] as const
                ).map(([what, has, todo]) => (
                  <li key={what} className="flex items-start gap-12">
                    <span className={`mt-2 flex size-icon-20 shrink-0 items-center justify-center rounded-full ${has ? 'bg-accent-primary text-text-on-accent' : 'ring-1 ring-inset ring-border-control'}`} aria-hidden="true">
                      {has && <Icon name="check" size={16} />}
                    </span>
                    <span className="flex min-w-0 flex-col gap-2">
                      <span className="text-body-s font-medium text-text-primary">{what}</span>
                      <span className="text-body-s text-text-secondary">{has ? 'Included' : todo}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-surface-subtle pt-12 text-body-s text-text-secondary">First claim? Your insurer may ask for the last 12 months of records.</p>
              <p className="text-body-s text-text-secondary">Deadlines differ. Check your policy.</p>
            </Card>
          )}
          {/* Figma 17: the paper as it will look */}
          <Card className="mt-16 flex flex-col gap-16 p-24 text-caption ring-1 ring-inset ring-border-control">
            <div className="flex items-center justify-between gap-16">
              <Logo />
              <span className="text-caption text-text-secondary">{record.date}</span>
            </div>
            <h2 className="font-display text-title font-medium">{record.title}</h2>
            {record.pets.map((p) => (
              <div key={p.heading} className="flex flex-col gap-2">
                <p className="text-body font-medium text-text-primary">{p.heading}</p>
                {p.sections.map((s, i) => (
                  <div key={s.title ?? i} className={s.title ? 'mt-8' : ''}>
                    {s.title && <p className="text-caption font-medium text-text-secondary uppercase">{s.title}</p>}
                    {s.lines.map((l) => (
                      <p key={l.text} className={l.warn ? 'text-status-waiting-text' : 'text-text-secondary'}>
                        {l.text}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            ))}
            {/* The papers that go with it: photos become pages of the PDF, PDFs are sent along as files */}
            {record.papers.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-body font-medium text-text-primary">Vet papers</p>
                {record.papers.map((p) => (
                  <p key={p.fileName} className="text-text-secondary">
                    {[p.title, p.detail].filter(Boolean).join(' · ')}
                  </p>
                ))}
              </div>
            )}
            {record.contacts.lines.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-body font-medium text-text-primary">{record.contacts.title}</p>
                {record.contacts.lines.map((l) => (
                  <p key={l.text} className="text-text-secondary">
                    {l.text}
                  </p>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </StackScreen>
  )
}

/** When are you away? From and To, up to 28 days (pre-filled: tomorrow, five days). */
function DatesForm({ stay, onSave }: { stay?: { from: string; to: string }; onSave: (s: { from: string; to: string }) => void }) {
  const [from, setFrom] = useState(stay?.from ?? addDays(today(), 1))
  const [to, setTo] = useState(stay?.to ?? addDays(today(), 5))
  const length = daysBetween(from, to) + 1
  const error = !from || !to ? undefined : length < 1 ? 'Pick a day on or after the first one' : length > MAX_DAYS ? `Up to ${MAX_DAYS} days` : undefined
  return (
    <form
      className="flex flex-col gap-16 pb-24"
      onSubmit={(e) => {
        e.preventDefault()
        if (from && to && !error) onSave({ from, to })
      }}
    >
      <h2 className="text-body font-medium text-text-primary">When are you away?</h2>
      <div className="grid grid-cols-2 gap-8">
        <TextField label="From" type="date" min={today()} value={from} onChange={(e) => setFrom(e.target.value)} />
        <TextField label="To" type="date" min={from} value={to} error={error} onChange={(e) => setTo(e.target.value)} />
      </div>
      <Button type="submit" full size="large" disabled={!from || !to || !!error}>
        Save
      </Button>
    </form>
  )
}
