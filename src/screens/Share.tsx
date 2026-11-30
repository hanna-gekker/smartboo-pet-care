// Share records — Figma 15 "Who is it for?" → 16 "Which pets?" → 17 PDF preview → 17a the iOS share sheet.
// The preview and the PDF come from one builder (lib/shareRecord.ts), so what you see is what they get.

import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AttentionCard } from '../components/AttentionCard'
import { BooHint } from '../components/BooHint'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Checkbox } from '../components/Checkbox'
import { Icon } from '../components/Icon'
import { ListRow } from '../components/ListRow'
import { Logo } from '../components/Logo'
import { PetAvatar } from '../components/PetAvatar'
import { StackScreen } from '../components/ui'
import { useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { sharePdf } from '../lib/pdf'
import { formatDay } from '../lib/dates'
import { formatUsd } from '../lib/money'
import { buildRecord, claimChecklist, claimVisits, petLine, SETS, type SetKey } from '../lib/shareRecord'
import { joinNames } from '../lib/vaccines'

export function Share() {
  const [params] = useSearchParams()
  const app = useApp()
  const showToast = useUi((s) => s.showToast)
  // Back from Edit (adding care notes): the same record and step are still here
  const kept = useLocation().state as { set?: SetKey; step?: 1 | 2 | 3; chosen?: string[] } | null
  const [step, setStep] = useState<1 | 2 | 3>(kept?.step ?? 1)
  const [set, setSet] = useState<SetKey>(kept?.set ?? 'boarding')
  // Opened from a pet's folder: that pet is already picked, so "Which pets?" is skipped (Back from the preview
  // still opens it, to add another pet)
  const fromPet = params.get('pet')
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
  const record = step === 3 && !pickingVisit ? buildRecord(set, picked, app, visit) : undefined
  const checklist = visit && claimChecklist(visit, app)
  const openBoo = useUi((s) => s.openBoo)
  // Pet sitter: the first picked pet with no care notes yet
  const noNotes = app.pets.find((p) => picked.includes(p.id) && !p.careNotes)
  const navigate = useNavigate()

  return (
    <StackScreen
      title={step === 1 ? 'Share records' : step === 2 || pickingVisit ? setInfo.title : 'Preview'}
      withTabBar={false}
      onBack={step > 1 ? () => (step === 3 && visit ? setVisitId(undefined) : setStep((step - 1) as 1 | 2)) : undefined}
      footer={
        step === 1 ? (
          <Button full size="large" onClick={() => setStep(fromPet && picked.length ? 3 : 2)}>
            {fromPet && picked.length ? `Make PDF · ${picked.length} ${picked.length === 1 ? 'pet' : 'pets'}` : 'Next · pick pets'}
          </Button>
        ) : step === 2 ? (
          <Button full size="large" disabled={!picked.length} onClick={() => setStep(3)}>
            {picked.length ? `Make PDF · ${picked.length} ${picked.length === 1 ? 'pet' : 'pets'}` : 'Make PDF'}
          </Button>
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
                  <Checkbox checked={chosen.includes(p.id)} />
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
          {set === 'sitter' && noNotes && (
            <div className="mt-16">
              <BooHint
                actions={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      navigate('.', { replace: true, state: { set, step, chosen } })
                      navigate(`/pets/${noNotes.id}/edit`)
                    }}
                  >
                    Edit
                  </Button>
                }
              >
                Add care notes for {noNotes.name} so the sitter knows the routine.
              </BooHint>
            </div>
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
