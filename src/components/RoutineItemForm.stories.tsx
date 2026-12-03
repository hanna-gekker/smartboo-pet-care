import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { RoutineItemForm } from './RoutineItemForm'

const meta = {
  title: 'Care sheet/RoutineItemForm',
  component: RoutineItemForm,
  args: { item: { id: 'r1', title: 'Breakfast', detail: '1 cup of kibble, the blue bowl', time: '07:30' }, isNew: false, onSave: fn(), onDelete: fn() },
  decorators: [(Story) => <div className="w-[358px] rounded-24 bg-surface-card p-24">{Story()}</div>],
} satisfies Meta<typeof RoutineItemForm>

export default meta
type Story = StoryObj<typeof meta>

export const EveryDay: Story = {}
export const New: Story = { args: { item: { id: 'r2', title: '' }, isNew: true } }
export const EveryOtherDay: Story = { args: { item: { id: 'r3', title: 'Brush teeth', time: '20:00', often: 'other', next: '2026-12-05' } } }
export const SomeDays: Story = { args: { item: { id: 'r4', title: 'Feed crickets', time: '17:00', often: 'days', weekdays: [1, 4] } } }
export const WithPhoto: Story = { args: { item: { id: 'r5', title: 'Breakfast', time: '07:30', photo: '/pets/rocky.jpg' } } }
