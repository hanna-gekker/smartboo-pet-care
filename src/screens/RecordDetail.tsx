// Opens one record in the record sheet (Pet folder → History, Schedule → Happened): reads it from the store,
// lets the owner change a symptom's answers, share it, open the vet paper it came from, stop the course of meds it
// started, or delete it (with Undo).

import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { RecordSheet } from '../components/RecordSheet'
import { medOfRecord, petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { Pet, PetRecord } from '../data/types'
import { answersLine, SYMPTOM_CHOICES, SYMPTOM_CHOICES_BEFORE } from '../lib/boo'
import { formatDay, formatTime, today } from '../lib/dates'
import { formatUsd } from '../lib/money'
import { openPaperPdf, paperIsPdf, paperPicture } from '../lib/papers'
import { recordIcon, recordKind } from '../lib/records'

const canShare = () => Capacitor.isNativePlatform() || typeof navigator.share === 'function'

export function RecordDetail({ recordId, onClose }: { recordId: string | null; onClose: () => void }) {
  const { records, pets, documents, vaccines, meds, tasks, addRecord, removeRecord, updateRecord, stopMed, removeMed, removeDocument, restore } = useApp()
  const [editing, setEditing] = useState(false)
  const { showToast } = useUi()
  // A tap on "From a vet paper" shows the paper's own record in the same sheet
  const [shownId, setShownId] = useState<string | null>(null)
  const id = shownId ?? recordId
  const record = records.find((r) => r.id === id)
  const pet = record && petById(pets, record.petId)
  // A document's own record shows the paper that was kept with it
  const paperFile = record?.type === 'document' ? documents.find((d) => d.id === record.documentId)?.fileName : undefined
  const [shown, setShown] = useState<{ file: string; picture?: string }>()
  useEffect(() => {
    let live = true
    if (paperFile) void paperPicture(paperFile).then((p) => live && setShown({ file: paperFile, picture: p }))
    return () => {
      live = false
    }
  }, [paperFile])
  const picture = shown?.file === paperFile ? shown?.picture : undefined
  const close = () => {
    setEditing(false)
    setShownId(null)
    onClose()
  }
  if (!recordId || !record || !pet) return null

  const doc = record.documentId ? documents.find((d) => d.id === record.documentId) : undefined
  const docRecord = doc && record.type !== 'document' ? records.find((r) => r.type === 'document' && r.documentId === doc.id) : undefined
  const title = titleOf(record, pet)
  const time = record.time ? formatTime(record.time) : ''
  const day = formatDay(record.date, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  // The record that started a course of meds: the course can be stopped here, and Delete takes the course with it
  const med = medOfRecord(record, meds)
  const running = med && (!med.until || med.until >= today())
  const details = record.answers?.length ? undefined : record.type === 'weight' ? undefined : record.type === 'expense' && record.amount !== undefined ? formatUsd(record.amount) : record.detail

  if (editing)
    return (
      <BottomSheet open onClose={close} label={title}>
        <RecordEdit
          key={record.id}
          record={record}
          unit={pet.weightUnit}
          onCancel={() => setEditing(false)}
          onSave={(patch) => {
            updateRecord(record.id, patch)
            setEditing(false)
          }}
        />
      </BottomSheet>
    )

  return (
    <BottomSheet open onClose={close} label={title}>
      <RecordSheet
        icon={recordIcon[record.type]}
        kind={recordKind[record.type]}
        title={title}
        pet={pet}
        when={[day, time].filter(Boolean).join(' · ')}
        said={record.said}
        saidWhen={[formatDay(record.date), time].filter(Boolean).join(', ')}
        question={record.question}
        choices={record.question ? (record.answers?.some((a) => SYMPTOM_CHOICES_BEFORE[1].includes(a)) ? SYMPTOM_CHOICES_BEFORE : SYMPTOM_CHOICES) : undefined}
        answers={record.answers}
        onAnswer={(answers) =>
          updateRecord(record.id, {
            answers: answers.length ? answers : undefined,
            detail: answers.length ? answersLine(answers) : undefined,
          })
        }
        details={details}
        paper={paperFile ? { picture, pdf: paperIsPdf(paperFile) ? { title: record.title, onOpen: () => void openPaperPdf(paperFile, record.title) } : undefined } : undefined}
        source={
          docRecord && doc
            ? {
                title: doc.title,
                subtitle: [doc.clinic, formatDay(doc.date)].filter(Boolean).join(' · '),
                onOpen: () => setShownId(docRecord.id),
              }
            : undefined
        }
        onShare={canShare() ? () => void share(record, pet, title, details) : undefined}
        onEdit={() => setEditing(true)}
        actions={
          running
            ? [
                {
                  label: 'Stop course',
                  onClick: () => {
                    stopMed(med.id)
                    showToast(`${med.name} stopped`, () => restore({ meds, tasks }))
                    close()
                  },
                },
              ]
            : undefined
        }
        onDelete={() => {
          // A vet paper goes with everything filed from it; a course's first record goes with the course
          if (record.type === 'document' && doc) {
            removeDocument(doc.id)
            showToast(`Deleted from ${pet.name}’s history`, () => restore({ documents, records, vaccines, meds, tasks }))
          } else {
            removeRecord(record.id)
            if (med) removeMed(med.id)
            showToast(`Deleted from ${pet.name}’s history`, () => (med ? restore({ records, meds, tasks }) : addRecord(record)))
          }
          close()
        }}
      />
    </BottomSheet>
  )
}

function titleOf(r: PetRecord, pet: Pet) {
  return r.type === 'weight' && r.value !== undefined ? `Weight · ${r.value} ${pet.weightUnit}` : r.title
}

async function share(r: PetRecord, pet: Pet, title: string, details?: string) {
  const text = [
    `${pet.name} · ${title}`,
    [formatDay(r.date, { month: 'long', day: 'numeric', year: 'numeric' }), r.time && formatTime(r.time)].filter(Boolean).join(', '),
    details,
    r.answers?.length ? answersLine(r.answers) : undefined,
    r.said && `“${r.said}”`,
  ]
    .filter(Boolean)
    .join('\n')
  try {
    await Share.share({ title: `${pet.name} · ${title}`, text })
  } catch {
    // Closed the share sheet
  }
}

/** The fields to correct a record: its title and day; for a weight, the number. */
function RecordEdit({ record, unit, onSave, onCancel }: { record: PetRecord; unit: string; onSave: (patch: Partial<PetRecord>) => void; onCancel: () => void }) {
  const isWeight = record.type === 'weight'
  // An amount can be corrected where there is one: an expense, or an invoice Boo read
  const hasAmount = record.type === 'expense' || record.amount !== undefined
  const [amount, setAmount] = useState(record.amount !== undefined ? String(record.amount) : '')
  const spent = parseFloat(amount.replace(',', '.'))
  const [title, setTitle] = useState(record.title)
  const [date, setDate] = useState(record.date)
  const [weight, setWeight] = useState(record.value !== undefined ? String(record.value) : '')
  const value = parseFloat(weight.replace(',', '.'))
  const ready = !!date && (isWeight ? value > 0 : title.trim() !== '') && (record.type !== 'expense' || spent > 0)
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onSave(isWeight ? { date, value } : { date, title: title.trim(), ...(hasAmount && { amount: spent > 0 ? Math.round(spent * 100) / 100 : undefined }) })
      }}
      className="flex flex-col gap-16 pt-8 pb-24"
    >
      <div className="flex flex-col gap-8">
        {isWeight ? (
          <TextField label={`Weight (${unit})`} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} autoComplete="off" />
        ) : (
          <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        )}
        {hasAmount && <TextField label="Amount ($)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} autoComplete="off" />}
        <TextField label="Date" type="date" max={today()} trailingIcon="calendar" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="flex flex-col gap-8">
        <Button full size="large" type="submit" disabled={!ready}>
          Save
        </Button>
        <Button full variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
