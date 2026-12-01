// Papers — the shelf of vet papers, for every pet (the second tab, decided Nov 30, 2026): the two reasons people
// keep the app are "put the paper somewhere safe" and "show it right now". Newest first, a tile per paper with its
// picture; a tap opens the paper's record (with the paper itself, Share and Delete). Chips narrow it to one pet.
// Snap adds a paper; Share records opens the share flow.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { BooBubble } from '../components/BooBubble'
import { Button } from '../components/Button'
import { IconButton } from '../components/IconButton'
import { PaperTile } from '../components/PaperTile'
import { Chip } from '../components/ui'
import type { PetDocument } from '../data/types'
import { petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { formatDay, today } from '../lib/dates'
import { paperIcon, paperIsPdf, paperPicture } from '../lib/papers'
import { RecordDetail } from './RecordDetail'

export function Papers() {
  const navigate = useNavigate()
  const openBoo = useUi((s) => s.openBoo)
  const { pets, documents, records } = useApp()
  const [petId, setPetId] = useState<string>()
  const [openRecord, setOpenRecord] = useState<string | null>(null)

  const shown = documents.filter((d) => !petId || d.petId === petId).sort((a, b) => b.date.localeCompare(a.date))
  const thisYear = today().slice(0, 4)
  const when = (d: PetDocument) => formatDay(d.date, d.date.startsWith(thisYear) ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <div className="pt-safe min-h-dvh px-16 pb-tab-bar-room">
      {/* The same header as Pets: a caption over the title, the main action on the baseline */}
      <header className="flex items-end gap-8 pt-32 pb-16">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="text-body-s text-text-secondary">
            {documents.length} {documents.length === 1 ? 'paper' : 'papers'}
          </p>
          <h1 className="font-display text-display font-medium">Papers</h1>
        </div>
        <IconButton variant="primary" icon="camera" label="Snap a vet paper" onClick={() => openBoo('snap')} className="-mr-2 -mb-2" />
      </header>

      {documents.length === 0 ? (
        <BooBubble
          action={
            <Button full size="large" icon="camera" onClick={() => openBoo('snap')}>
              Snap a vet paper
            </Button>
          }
        >
          Just hand it to Boo.
        </BooBubble>
      ) : (
        <div className="flex flex-col gap-16">
          {pets.length > 1 && (
            <div role="radiogroup" aria-label="Pet" className="swipe-row -mx-16 -my-4 flex gap-8 px-16 py-4">
              <Chip role="radio" active={!petId} onClick={() => setPetId(undefined)}>
                All pets
              </Chip>
              {pets
                .filter((p) => documents.some((d) => d.petId === p.id))
                .map((p) => (
                  <Chip key={p.id} role="radio" active={petId === p.id} onClick={() => setPetId(p.id)}>
                    {p.name}
                  </Chip>
                ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-12 gap-y-16">
            {shown.map((d) => (
              <Paper
                key={d.id}
                document={d}
                meta={[petById(pets, d.petId)?.name, when(d)].filter(Boolean).join(' · ')}
                onOpen={() => setOpenRecord(records.find((r) => r.type === 'document' && r.documentId === d.id)?.id ?? null)}
              />
            ))}
          </div>

          <Button full variant="secondary" icon="share" onClick={() => navigate(petId ? `/share?pet=${petId}` : '/share')}>
            Share records
          </Button>
        </div>
      )}
      <RecordDetail recordId={openRecord} onClose={() => setOpenRecord(null)} />
    </div>
  )
}

/** A tile that loads its paper's picture from the phone. */
function Paper({ document, meta, onOpen }: { document: PetDocument; meta: string; onOpen: () => void }) {
  const [picture, setPicture] = useState<string>()
  const file = document.fileName
  useEffect(() => {
    let live = true
    if (file) void paperPicture(file).then((p) => live && setPicture(p))
    return () => {
      live = false
    }
  }, [file])
  return (
    <PaperTile
      title={document.title}
      meta={meta}
      picture={file ? picture : undefined}
      icon={paperIcon(document.title)}
      pdf={!!file && paperIsPdf(file)}
      onOpen={onOpen}
    />
  )
}
