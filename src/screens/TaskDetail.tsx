// Opens one task (Today → Coming up, Schedule → To do) in the record sheet: what it is, the pet and when, and
// Delete (with Undo). Checking it off stays on the row's circle.

import { BottomSheet } from '../components/BottomSheet'
import type { IconName } from '../components/Icon'
import { RecordSheet } from '../components/RecordSheet'
import type { TaskKind } from '../data/types'
import { petById, useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { formatDay, formatTime } from '../lib/dates'
import { rowDetail } from '../lib/tasks'

const taskIcon: Record<TaskKind, IconName> = {
  vaccine: 'syringe',
  med: 'pill',
  lab: 'file-text',
  insurance: 'file-text',
  vet: 'stethoscope',
  chore: 'calendar',
}

export function TaskDetail({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const { tasks, pets, addTask, removeTask } = useApp()
  const showToast = useUi((s) => s.showToast)
  const task = tasks.find((x) => x.id === taskId)
  const pet = task && petById(pets, task.petId)
  if (!task || !pet) return null
  const day = formatDay(task.date, { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <BottomSheet open onClose={onClose} label={task.title}>
      <RecordSheet
        icon={taskIcon[task.kind]}
        kind="Reminder"
        title={task.title}
        pet={pet}
        when={[day, task.time && formatTime(task.time)].filter(Boolean).join(' · ')}
        details={rowDetail(task)}
        onDelete={() => {
          removeTask(task.id)
          showToast('Deleted from Schedule', () => addTask(task))
          onClose()
        }}
      />
    </BottomSheet>
  )
}
