// Opens one task (Today → Coming up, Schedule → To do) in the record sheet: what it is, the pet and when, and
// Edit (move it to another day or time) and Delete (with Undo). Checking it off stays on the row's circle.

import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import type { IconName } from '../components/Icon'
import { RecordSheet } from '../components/RecordSheet'
import type { Repeat, TaskKind } from '../data/types'
import { petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { addDays, formatDay, formatTime, today } from '../lib/dates'
import { REPEATS, repeatLabel, rowDetail } from '../lib/tasks'

const taskIcon: Record<TaskKind, IconName> = {
  vaccine: 'syringe',
  med: 'pill',
  lab: 'file-text',
  insurance: 'file-text',
  vet: 'stethoscope',
  chore: 'calendar',
  reminder: 'bell',
}

export function TaskDetail({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const { tasks, pets, addTask, removeTask, updateTask, skipTask, toggleTask, restore } = useApp()
  const [editing, setEditing] = useState(false)
  const showToast = useUi((s) => s.showToast)
  const task = tasks.find((x) => x.id === taskId)
  const navigate = useNavigate()
  const pet = task && petById(pets, task.petId)
  if (!task || !pet) return null
  const close = () => {
    setEditing(false)
    onClose()
  }
  // Moving a task to another day or time
  if (editing)
    return (
      <BottomSheet open onClose={close} label={task.title}>
        <TaskEdit
          key={task.id}
          date={task.date}
          time={task.time}
          repeat={task.repeat}
          onCancel={() => setEditing(false)}
          onSave={(patch) => {
            updateTask(task.id, patch)
            setEditing(false)
          }}
        />
      </BottomSheet>
    )
  const day = formatDay(task.date, { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <BottomSheet open onClose={close} label={task.title}>
      <RecordSheet
        icon={taskIcon[task.kind]}
        kind="Reminder"
        title={task.title}
        pet={pet}
        when={[day, task.time && formatTime(task.time), repeatLabel(task.repeat)].filter(Boolean).join(' · ')}
        details={rowDetail(task)}
        // The thing people open a task for: checking it off, with the same toast and Undo as the circle in the list
        primary={
          task.doneAt || task.skippedAt
            ? undefined
            : task.kind === 'insurance'
              ? {
                  // A claim to file (COMPONENTS §60): the thing to do is the claim pack itself; Done moves to the quiet row
                  label: 'File a claim',
                  onClick: () => {
                    close()
                    navigate(`/share?pet=${task.petId}&set=claim`)
                  },
                }
              : {
                label: 'Done',
                onClick: () => {
                  toggleTask(task.id)
                  showToast(`${task.title} — done`, () => toggleTask(task.id))
                  close()
                },
              }
        }
        onEdit={() => setEditing(true)}
        actions={
          task.doneAt || task.skippedAt
            ? undefined
            : [
                ...(task.kind === 'insurance'
                  ? [
                      {
                        label: 'Done',
                        onClick: () => {
                          toggleTask(task.id)
                          showToast(`${task.title} — done`, () => toggleTask(task.id))
                          close()
                        },
                      },
                    ]
                  : []),
                {
                  // Not doing it this time: it stays on its day, greyed, and is no longer asked for
                  label: 'Skip',
                  onClick: () => {
                    skipTask(task.id)
                    showToast('Skipped', () => restore({ tasks }))
                    close()
                  },
                },
                // (a claim has Done in this row instead: Edit moves its day)
                ...(task.kind === 'insurance'
                  ? []
                  : [
                      {
                        label: 'Snooze',
                        onClick: () => {
                          updateTask(task.id, { date: addDays(today(), 1) })
                          showToast('Moved to tomorrow', () => restore({ tasks }))
                          close()
                        },
                      },
                    ]),
              ]
        }
        onDelete={() => {
          removeTask(task.id)
          showToast('Deleted from Schedule', () => addTask(task))
          close()
        }}
      />
    </BottomSheet>
  )
}

function TaskEdit({ date: was, time: wasTime, repeat: wasRepeat, onSave, onCancel }: { date: string; time?: string; repeat?: Repeat; onSave: (patch: { date: string; time?: string; repeat?: Repeat }) => void; onCancel: () => void }) {
  const [date, setDate] = useState(was)
  const [time, setTime] = useState(wasTime ?? '')
  const [repeat, setRepeat] = useState<Repeat | ''>(wasRepeat ?? '')
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (date) onSave({ date, time: time || undefined, repeat: repeat || undefined })
      }}
      className="flex flex-col gap-16 pt-8 pb-24"
    >
      <div className="flex flex-col gap-8">
        <TextField label="Date" type="date" trailingIcon="calendar" value={date} onChange={(e) => setDate(e.target.value)} />
        <TextField label="Time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <TextField label="Repeat" value={repeat} onChange={(e: ChangeEvent<HTMLSelectElement>) => setRepeat(e.target.value as Repeat | '')} options={REPEATS} />
      </div>
      <div className="flex flex-col gap-8">
        <Button full size="large" type="submit" disabled={!date}>
          Save
        </Button>
        <Button full variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
