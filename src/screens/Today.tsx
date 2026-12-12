import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AskBooInput } from '../components/AskBooInput'
import { BooHint } from '../components/BooHint'
import { Button } from '../components/Button'
import { BooCharacter } from '../components/BooCharacter'
import { Card } from '../components/Card'
import { Icon } from '../components/Icon'
import { IconButton } from '../components/IconButton'
import { Logo } from '../components/Logo'
import { ListRow } from '../components/ListRow'
import { NextUpCard } from '../components/NextUpCard'
import { TaskRow } from '../components/TaskRow'
import { QuickAdd } from '../components/ui'
import { petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import type { Task } from '../data/types'
import { addDays, birthdaySoon, formatDay, greeting, relative, toDay, today } from '../lib/dates'
import { petColor } from '../lib/petColors'
import { asksAboutShots } from '../lib/species'
import { lastEvent } from '../lib/records'
import { collapseDoses, isOpen, nextUpMeta, petStatus, rowDetail, taskMeta, taskPill, taskState } from '../lib/tasks'
import { joinNames, shortVaccine } from '../lib/vaccines'
import { makeBackup } from '../lib/backup'
import { shareFile } from '../lib/shareFile'
import { TaskDetail } from './TaskDetail'

const byUrgency = (a: Task, b: Task) => (a.date + (a.time ?? '99')).localeCompare(b.date + (b.time ?? '99'))

/** Figma "1 · Today": header, Next up, Boo card, Coming up (a checklist: done tasks stay, crossed out), Your pack.
 *  Figma 6m: while a pet's shots are unknown, Boo's hint asks for the last vet paper in place of the Boo card. */
export function Today() {
  const navigate = useNavigate()
  const openBoo = useUi((s) => s.openBoo)
  const { pets, tasks, records, vaccines, settings, updateSettings, toggleTask } = useApp()
  const showToast = useUi((s) => s.showToast)
  const t = today()
  const [openTask, setOpenTask] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  // Ticked off in Coming up: the row stays where it was, checked and crossed out, for a moment (held), then folds
  // away into "N done today" (leaving), and the count nudges — so you see what you did (Nov 30)
  const [held, setHeld] = useState<Record<string, number>>({})
  const [leaving, setLeaving] = useState<string[]>([])

  const open = tasks.filter((x) => isOpen(x, t)).sort(byUrgency)
  const overdue = open.filter((x) => taskState(x) === 'waiting')
  // Important items (not daily chores), overdue first
  const important = open.filter((x) => x.kind !== 'chore' && x.date <= addDays(t, 60))
  const nextUp = overdue[0] ?? open.find((x) => x.date === t) ?? important[0]
  // Figma 1: vaccines of one pet due the same day are one Next up — "Rabies & DHPP"
  const nextGroup = !nextUp ? [] : nextUp.kind === 'vaccine' ? open.filter((x) => x.kind === 'vaccine' && x.petId === nextUp.petId && x.date === nextUp.date) : [nextUp]
  const nextTitle = nextGroup.length > 1 ? joinNames(nextGroup.map((x) => shortVaccine(x.vaccine ?? x.title))) : nextUp?.title
  // (the doses of one med on one day are one row, so two pills a day don't take half the list)
  const doses = collapseDoses([...overdue, ...open.filter((x) => !overdue.includes(x))].filter((x) => !nextGroup.includes(x) && (x.date <= addDays(t, 1) || (x.kind !== 'chore' && x.date <= addDays(t, 60)))), t)
  const upcoming = doses.tasks.slice(0, 4)
  // The list is what is still to do: at most four, overdue first. What was done today folds into one line under
  // it ("2 done today"), which opens the checked rows — so finished chores don't push the rest off the screen.
  // Everything ticked off today, whatever day it was due (an overdue one done today too, Nov 30)
  const doneToday = tasks.filter((x) => x.doneAt && toDay(new Date(x.doneAt)) === t).sort(byUrgency)
  const late = upcoming.filter((x) => x.date < t)
  const comingUp: Task[] = [...late, ...upcoming.filter((x) => x.date >= t)]
  // The rows just ticked off go back in at the place they had (unless Undo already brought them back as open)
  for (const [id, at] of Object.entries(held).sort((a, b) => a[1] - b[1])) {
    const x = tasks.find((y) => y.id === id)
    if (x?.doneAt && !comingUp.includes(x)) comingUp.splice(Math.min(at, comingUp.length), 0, x)
  }
  const folded = doneToday.filter((x) => !(x.id in held))
  const dueSoon = new Set(open.filter((x) => x.date <= addDays(t, 7)).map((x) => x.petId))
  const nextBig = important.find((x) => x.date > t)
  const nextUpPet = nextUp && petById(pets, nextUp.petId)
  // Figma 6m: on an empty Today (nothing up next), a pet whose shots Boo doesn't know yet → Boo asks for the last
  // vet paper in place of the Boo card (Not now: a week of quiet). A busy Today keeps the Boo card (Figma 1).
  const hintHidden = !!settings.gapHintHiddenUntil && settings.gapHintHiddenUntil > t
  const noShots = hintHidden || nextUp ? undefined : pets.find((p) => asksAboutShots(p.species) && !vaccines.some((v) => v.petId === p.id))

  // COMPONENTS §58: the records live only on this phone, so on a calm Today (nothing up next, no other hint) Boo
  // offers a backup file once there is something to lose and none was made in the last 30 days (Not now: 30 days).
  const backupDue =
    !nextUp &&
    !noShots &&
    records.length >= 5 &&
    (!settings.lastBackupAt || settings.lastBackupAt <= addDays(t, -30)) &&
    !(settings.backupHintHiddenUntil && settings.backupHintHiddenUntil > t)
  const exportBackup = async () => {
    try {
      await shareFile(await makeBackup(), `SmartBoo backup ${t}.json`, 'SmartBoo backup')
      updateSettings({ lastBackupAt: t })
    } catch {
      useUi.getState().showToast('Couldn’t make the backup. Try again.')
    }
  }

  const birthdays = pets.flatMap((pet) => {
    const b = pet.birthApprox ? undefined : birthdaySoon(pet.birthDate, 7, t)
    return b ? [{ pet, ...b }] : []
  })

  /** Figma 4 "Task done": checking something off says so, with Undo. */
  const markDone = (items: Task[], title: string) => {
    const ids = items.filter((x) => !x.doneAt).map((x) => x.id)
    ids.forEach((id) => toggleTask(id))
    if (ids.length) showToast(`${title} — done`, () => ids.forEach((id) => toggleTask(id)))
  }

  /** Coming up: tick off, hold the crossed-out row ~1 s, fold it away (300 ms), then it counts in "N done today". */
  const tickInList = (x: Task, at: number) => {
    setHeld((h) => ({ ...h, [x.id]: at }))
    markDone([x], x.title)
    setTimeout(() => setLeaving((l) => [...l, x.id]), 1000)
    setTimeout(() => {
      setHeld((h) => Object.fromEntries(Object.entries(h).filter(([id]) => id !== x.id)))
      setLeaving((l) => l.filter((id) => id !== x.id))
    }, 1300)
  }

  const row = (x: Task, showDate = x.date !== t, onTick?: () => void) => {
    const pet = petById(pets, x.petId)
    return (
      <TaskRow
        key={x.id}
        title={x.title}
        detail={rowDetail(x)}
        meta={taskMeta(x, pet?.name, { showDate, alsoAt: doses.alsoAt[x.id] })}
        state={taskState(x)}
        pet={pet}
        onToggle={() => (x.doneAt ? toggleTask(x.id) : onTick ? onTick() : markDone([x], x.title))}
        onOpen={() => setOpenTask(x.id)}
      />
    )
  }

  return (
    <div className="pt-safe min-h-dvh px-16 pb-tab-bar-room">
      {/* Header: logo and settings, then the date and the greeting */}
      <header>
        <div className="flex h-control-44 items-center justify-between">
          <Logo />
          <div className="-mr-2 flex gap-8">
            <IconButton variant="secondary" icon="calendar" label="Schedule" onClick={() => navigate('/schedule')} />
            <IconButton variant="secondary" icon="settings" label="Settings" onClick={() => navigate('/settings')} />
          </div>
        </div>
        <div className="flex flex-col gap-8 pt-24 pb-16">
          <p className="text-body-s text-text-secondary">{formatDay(t, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
          <h1 className="font-display text-display font-medium">{settings.owner?.name ? `${greeting()}, ${settings.owner.name}` : greeting()}</h1>
        </div>
      </header>

      <div className="flex flex-col gap-16">
        {/* A real birthday (not one worked out from an age): today Boo says so; in the week before, a quiet row */}
        {birthdays.map(({ pet, inDays, turns }) =>
          inDays === 0 ? (
            <BooHint key={pet.id} pose="happy">
              {pet.name} turns {turns} today
            </BooHint>
          ) : (
            <section key={pet.id} className="panel-card overflow-hidden rounded-24">
              <ListRow pet={pet} petColor={petColor(pet, pets)} title={`${pet.name}’s birthday`} subtitle={`turns ${turns} ${relative(addDays(t, inDays))}`} onClick={() => navigate(`/pets/${pet.id}`)} />
            </section>
          ),
        )}
        {nextUp ? (
          <NextUpCard
            pet={nextUpPet}
            title={nextTitle!}
            meta={nextUpMeta(nextUp, nextUpPet?.name, nextUpPet?.vet?.name)}
            status={taskPill(nextUp)}
            onDone={() => markDone(nextGroup, nextTitle!)}
            onBookVet={
              nextUpPet?.vet
                ? () => {
                    window.location.href = `tel:${nextUpPet.vet!.phone}`
                  }
                : undefined
            }
          />
        ) : noShots ? null : (
          // Figma 6h "All good card": a 48 soft check, "All good." and what comes next ("Next: Bordetella in 5 months.")
          <Card className="flex items-center gap-16 p-24">
            {/* Everything for today checked off: a happy Boo in place of the check */}
            {doneToday.length > 0 ? (
              <BooCharacter look="mini" size={48} pose="happy" />
            ) : (
              <span className="flex size-avatar-48 shrink-0 items-center justify-center rounded-full bg-accent-primary-subtle text-accent-on-subtle" aria-hidden="true">
                <Icon name="check" size={24} />
              </span>
            )}
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-body font-medium text-text-primary">All good.</p>
              <p className="text-body-s text-text-secondary">{nextBig ? `Next: ${nextBig.title} ${relative(nextBig.date)}.` : 'Nothing due soon.'}</p>
            </div>
          </Card>
        )}

        {/* Coming up sits right under Next up (Dec 11): what is due is in sight when the app opens; Boo's card follows */}
        {(comingUp.length > 0 || folded.length > 0) && (
          <section aria-label="Coming up" className="panel-card overflow-hidden rounded-24">
            <div className="flex items-center justify-between gap-16 px-24 pt-24 pb-16">
              <h2 className="font-display text-title font-medium">Coming up</h2>
              <button type="button" onClick={() => navigate('/schedule')} className="press -my-12 -mr-8 min-h-control-44 rounded-full px-8 text-caption text-accent-primary">
                See schedule
              </button>
            </div>
            {comingUp.map((x, i) => (
              <div key={x.id} className="task-fold" data-leaving={leaving.includes(x.id) || undefined}>
                <div>{row(x, x.date !== t, () => tickInList(x, i))}</div>
              </div>
            ))}
            {folded.length > 0 && (
              <>
                <button
                  type="button"
                  aria-expanded={showDone}
                  onClick={() => setShowDone((v) => !v)}
                  className="focus-inset flex min-h-control-44 w-full items-center justify-between gap-16 px-24 py-12 text-left text-body-s text-text-secondary active:bg-surface-subtle"
                >
                  <span>
                    <span key={folded.length} className="count-bump">
                      {folded.length}
                    </span>{' '}
                    done today
                  </span>
                  <Icon name="chevron-right" size={20} className={`shrink-0 transition-transform ${showDone ? 'rotate-90' : ''}`} />
                </button>
                {showDone && folded.map((x) => row(x))}
              </>
            )}
          </section>
        )}

        {/* Boo card — or, while a pet's shots are unknown, Boo asking for the last vet paper (Figma 6m) */}
        {noShots ? (
          <BooHint
            actions={
              <>
                <Button icon="camera" onClick={() => openBoo('snap')}>
                  Snap a vet paper
                </Button>
                <Button variant="ghost" onClick={() => updateSettings({ gapHintHiddenUntil: addDays(t, 7) })}>
                  Not now
                </Button>
              </>
            }
          >
            I don’t know {noShots.name}’s shots yet. Snap the last vet paper?
          </BooHint>
        ) : backupDue ? (
          <BooHint
            actions={
              <>
                <Button icon="share" onClick={exportBackup}>
                  Export backup
                </Button>
                <Button variant="ghost" onClick={() => updateSettings({ backupHintHiddenUntil: addDays(t, 30) })}>
                  Not now
                </Button>
              </>
            }
          >
            Everything lives on this phone. Save a backup file, just in case?
          </BooHint>
        ) : (
          <section aria-label="Boo" className="flex flex-col gap-16 rounded-24 bg-ai-card p-24 ring-1 ring-inset ring-border-ai-card shadow-card">
            <div className="flex items-center gap-16">
              <button type="button" aria-label="Talk to Boo" onClick={() => openBoo('talk')} className="press shrink-0 rounded-full">
                <BooCharacter size={94} pose="wave" />
              </button>
              <div className="flex min-w-0 flex-col gap-4">
                <p className="flex items-center gap-4 text-caption text-text-primary">
                  <Icon name="sparkle-ai" size={16} className="shrink-0" />
                  Boo · your pet assistant
                </p>
                <p className="text-body font-medium text-text-primary">Snap a vet paper or just tell me — I’ll file it.</p>
              </div>
            </div>
            <AskBooInput placeholder="Tell Boo anything…" onType={() => openBoo('type')} onSnap={() => openBoo('snap')} onTalk={() => openBoo('talk')} />
            {/* The other way in, without Boo: one block for "add something", not two */}
            <div className="flex flex-col gap-8">
              <p className="text-caption text-text-primary">Add by hand</p>
              <QuickAdd plain onAdd={(what) => openBoo('hand', '', { what })} />
            </div>
          </section>
        )}

        {/* With Boo's hint in place of the Boo card, the quick-add chips stand on their own */}
        {(noShots || backupDue) && <QuickAdd onAdd={(what) => openBoo('hand', '', { what })} />}

        <section aria-label="Your pack" className="panel-card flex flex-col gap-8 overflow-hidden rounded-24 pt-24 pb-8">
          <div className="flex items-center justify-between gap-16 px-24">
            <h2 className="font-display text-title font-medium">Your pack</h2>
            {dueSoon.size > 0 && (
              <p className="text-caption text-text-secondary">
                {dueSoon.size} {dueSoon.size === 1 ? 'has' : 'have'} something due
              </p>
            )}
          </div>
          {/* A row per pet: the last thing filed for it under the name, what comes next on the right */}
          <div className="-mb-8">
            {pets.map((p) => {
              const status = petStatus(tasks, p.id)
              return (
                <ListRow
                  key={p.id}
                  pet={p}
                  petColor={petColor(p, pets)}
                  title={p.name}
                  note={lastEvent(records, p, t)}
                  value={<span className={status.overdue ? 'text-status-waiting-text' : undefined}>{status.label}</span>}
                  onClick={() => navigate(`/pets/${p.id}`)}
                />
              )
            })}
          </div>
        </section>
      </div>
      <TaskDetail taskId={openTask} onClose={() => setOpenTask(null)} />
    </div>
  )
}

