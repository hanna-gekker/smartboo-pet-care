// What a shared record says (Share → Figma 17): one builder for both the on-screen preview and the PDF, so the
// preview is exactly what the boarding place, the pet sitter, the new vet or the ER gets.

import type { AppData, Pet, PetRecord } from '../data/types'
import { isDoseOf } from '../data/useApp'
import { addDays, ageShort, formatDay, formatTime, today } from './dates'
import { formatUsd } from './money'
import { formatPhone } from './phone'
import { getsVaccines, speciesLabel } from './species'
import { currentVaccines, byDue, isOverdue, shortName } from './vaccines'

export type SetKey = 'boarding' | 'sitter' | 'vet' | 'emergency' | 'claim'

/** Figma 15 "Who is it for?" */
export const SETS: { key: SetKey; icon: 'home' | 'paw' | 'stethoscope' | 'shield-alert' | 'file-text'; title: string; /** On an Action tile (Pet folder · Share with). */ short: string; what: string; record: string }[] = [
  { key: 'boarding', icon: 'home', title: 'Boarding & groomer', short: 'Boarding', what: 'Vaccines, vet, your contacts', record: 'Boarding & groomer record' },
  { key: 'sitter', icon: 'paw', title: 'Pet sitter', short: 'Pet sitter', what: 'A care sheet to tick off: routine, meds, vet, your contacts', record: 'Care sheet' },
  { key: 'vet', icon: 'stethoscope', title: 'New vet', short: 'New vet', what: 'Everything: history, meds, vaccines, documents', record: 'New vet record' },
  { key: 'claim', icon: 'file-text', title: 'Insurance claim', short: 'Insurance', what: 'Invoice, visit records, policy', record: 'Insurance claim' },
  { key: 'emergency', icon: 'shield-alert', title: 'Emergency', short: 'Emergency', what: 'Meds now, allergies, last 2 weeks of symptoms, vet, weight', record: 'Emergency record' },
]

export type RecordLine = { text: string; warn?: boolean }
export type RecordSection = { title?: string; lines: RecordLine[] }
/** A vet paper kept on the phone that goes with the record: a photo becomes a page of the PDF, a PDF is sent
 *  along as its own file. */
export type SharePaper = { fileName: string; title: string; detail: string }
export type ShareRecord = { title: string; date: string; pets: { heading: string; sections: RecordSection[] }[]; contacts: RecordSection; papers: SharePaper[] }

const long = (day: string) => formatDay(day, { month: 'short', day: 'numeric', year: 'numeric' })

/** "Dog · vaccines: 2 overdue" / "Dog · vaccines up to date" / "Cat" (Figma 16). */
export function petLine(pet: Pet, data: Pick<AppData, 'vaccines'>): { text: string; overdue: string[] } {
  const vax = currentVaccines(data.vaccines, pet.id)
  const overdue = vax.filter((v) => isOverdue(v)).map(shortName)
  const status = !getsVaccines(pet.species) || !vax.length ? '' : overdue.length ? `vaccines: ${overdue.length} overdue` : 'vaccines up to date'
  return { text: [speciesLabel(pet.species), status].filter(Boolean).join(' · '), overdue }
}

/** The visits a claim can be filed for: a pet's invoices (a paper titled Invoice, or any paper with an amount),
 *  newest first. */
export function claimVisits(petIds: string[], data: Pick<AppData, 'records'>): PetRecord[] {
  return data.records
    .filter((r) => petIds.includes(r.petId) && r.type === 'document' && (r.amount !== undefined || /^invoice/i.test(r.title)))
    .sort((a, b) => b.date.localeCompare(a.date))
}

/** The papers of one visit: the invoice's own document and the pet's other documents from the same day. */
const visitDocuments = (visit: PetRecord, data: Pick<AppData, 'documents'>) => data.documents.filter((d) => d.petId === visit.petId && (d.id === visit.documentId || d.date === visit.date))

/** What a claim pack has of what insurers usually ask for (the app can't tell whether the invoice is itemized or
 *  paid; it only says which papers are in the pack). */
export function claimChecklist(visit: PetRecord, data: Pick<AppData, 'documents'>): { invoice: boolean; records: boolean } {
  const docs = visitDocuments(visit, data)
  return { invoice: docs.some((d) => d.id === visit.documentId && d.fileName), records: docs.some((d) => d.id !== visit.documentId) }
}

/** `visit`: for an Insurance claim, the invoice's record. */
export function buildRecord(set: SetKey, petIds: string[], data: AppData, visit?: PetRecord): ShareRecord {
  const t = today()
  const pets = (set === 'claim' && visit ? [visit.petId] : petIds).map((id) => data.pets.find((p) => p.id === id)).filter((p): p is Pet => !!p)
  // The papers themselves: boarding gets the ones the current vaccines came from (the proof they ask for), a new
  // vet gets every kept paper, a claim the papers of that visit, a sitter and an emergency record none. A paper
  // for two pets is sent once.
  const paperIds = new Set(
    set === 'emergency' || set === 'sitter'
      ? []
      : set === 'claim'
        ? (visit ? visitDocuments(visit, data).map((d) => d.id) : [])
      : set === 'boarding'
        ? pets.flatMap((p) => currentVaccines(data.vaccines, p.id).map((v) => v.documentId))
        : data.documents.filter((d) => pets.some((p) => p.id === d.petId)).map((d) => d.id),
  )
  const papers = [
    ...new Map(
      data.documents
        .filter((d) => paperIds.has(d.id) && d.fileName)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((d) => [d.fileName!, { fileName: d.fileName!, title: d.title, detail: [d.clinic, long(d.date)].filter(Boolean).join(' · ') }]),
    ).values(),
  ]
  return {
    papers,
    title: SETS.find((s) => s.key === set)!.record,
    date: long(t),
    pets: pets.map((p) => {
      const vax = currentVaccines(data.vaccines, p.id).sort(byDue)
      const meds = data.meds.filter((m) => m.petId === p.id && (!m.until || m.until >= t))
      const weights = data.records.filter((r) => r.petId === p.id && r.type === 'weight' && r.value !== undefined).sort((a, b) => b.date.localeCompare(a.date))
      const vaccineLines: RecordLine[] = vax.length
        ? vax.map((v) => ({
            text: `${shortName(v)} — given ${long(v.given)}${v.due ? ` · due ${long(v.due)}` : ''}${isOverdue(v) ? ' (overdue)' : ''}`,
            warn: isOverdue(v),
          }))
        : [{ text: 'No vaccine records yet' }]
      const medLines = meds.length ? meds.map((m) => ({ text: `${m.name} — ${m.dose}${m.until ? ` · until ${long(m.until)}` : ''}` })) : [{ text: 'None' }]
      const allergyLines = [{ text: p.allergies.join(', ') || 'None known' }]
      const weightLines = weights[0] ? [{ text: `${weights[0].value} ${p.weightUnit} · ${long(weights[0].date)}` }] : []
      const sections: RecordSection[] =
        set === 'boarding'
          ? getsVaccines(p.species)
            ? [{ lines: vaccineLines }]
            : []
          : set === 'claim'
            ? [
                // What the insurer needs to match the claim: the policy and the visit; the papers follow as pages
                { title: 'Insurance', lines: p.insurance ? [{ text: p.insurance }] : [] },
                {
                  title: 'Visit',
                  lines: visit
                    ? [{ text: [long(visit.date), visit.title.replace(/ · \$.*$/, ''), data.documents.find((d) => d.id === visit.documentId)?.clinic, visit.amount !== undefined && formatUsd(visit.amount)].filter(Boolean).join(' · ') }]
                    : [],
                },
              ]
          : set === 'sitter'
            ? [
                // What the person staying with the pet needs: the routine, what to give and when, what is coming up
                { title: 'Care notes', lines: (p.careNotes ?? '').split('\n').map((l) => l.trim()).filter(Boolean).map((text) => ({ text })) },
                {
                  title: 'Meds now',
                  lines: meds.map((m) => {
                    const times = [...new Set(data.tasks.filter((x) => isDoseOf(x, m) && x.date >= t && x.time).map((x) => x.time!))].sort().map((x) => formatTime(x))
                    return { text: [`${m.name} — ${m.dose}`, times.join(', '), m.until && `until ${long(m.until)}`].filter(Boolean).join(' · ') }
                  }),
                },
                {
                  title: 'Coming up',
                  lines: data.tasks
                    .filter((x) => x.petId === p.id && !x.doneAt && !x.skippedAt && x.kind !== 'med' && x.date >= t && x.date <= addDays(t, 14))
                    .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
                    .map((x) => ({ text: [formatDay(x.date, { weekday: 'short', month: 'short', day: 'numeric' }), x.time && formatTime(x.time), x.title].filter(Boolean).join(' · ') })),
                },
                { title: 'Allergies', lines: allergyLines },
              ]
          : set === 'emergency'
            ? [
                { title: 'Meds now', lines: medLines },
                { title: 'Allergies', lines: allergyLines },
                {
                  title: 'Symptoms, last 2 weeks',
                  lines: data.records
                    .filter((r) => r.petId === p.id && r.type === 'health' && r.date >= addDays(t, -14))
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .map((r) => ({ text: `${formatDay(r.date)} — ${r.title}` })),
                },
                ...(weightLines.length ? [{ title: 'Weight', lines: weightLines }] : []),
              ]
            : [
                ...(getsVaccines(p.species) ? [{ title: 'Vaccines', lines: vaccineLines }] : []),
                { title: 'Meds now', lines: medLines },
                { title: 'Allergies', lines: allergyLines },
                ...(weightLines.length ? [{ title: 'Weight', lines: weightLines }] : []),
                {
                  title: 'History',
                  lines: data.records
                    .filter((r) => r.petId === p.id && r.type !== 'weight' && r.type !== 'expense')
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 12)
                    .map((r) => ({ text: `${long(r.date)} — ${r.title}${r.detail ? ` · ${r.detail}` : ''}` })),
                },
                {
                  title: 'Documents',
                  lines: data.documents.filter((d) => d.petId === p.id).map((d) => ({ text: [d.title, d.clinic, long(d.date)].filter(Boolean).join(' · ') })),
                },
              ]
      // An empty list says so instead of vanishing
      for (const s of sections) if (!s.lines.length) s.lines.push({ text: 'None logged' })
      return {
        heading: [p.name, speciesLabel(p.species), p.breed, ageShort(p.birthDate), set !== 'boarding' && p.microchip && `Chip ${p.microchip}`].filter(Boolean).join(' · '),
        sections,
      }
    }),
    contacts: {
      title: 'Vet & owner',
      lines: [
        // A sitter also gets the vets added in Settings (the emergency clinic)
        ...[...new Map([...pets.filter((p) => p.vet).map((p) => p.vet!), ...(set === 'sitter' ? (data.settings.vets ?? []) : [])].map((v) => [v.name, v])).values()].map((v) => ({
          text: [v.name, v.clinic, formatPhone(v.phone)].filter(Boolean).join(' · '),
        })),
        ...(data.settings.owner?.name ? [{ text: [data.settings.owner.name, formatPhone(data.settings.owner.phone), data.settings.owner.email].filter(Boolean).join(' · ') }] : []),
      ],
    },
  }
}
