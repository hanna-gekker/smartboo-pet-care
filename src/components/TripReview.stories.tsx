import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { TripReview } from './TripReview'

const groups = [
  { title: 'Dates away', rows: [{ key: 'stay', title: 'Mon, Dec 14 – Mon, Dec 21, 2026', keep: true }] },
  {
    title: 'Routine',
    rows: [
      { key: 'r1', when: '6 PM', title: 'Dinner', detail: 'half a can', keep: true },
      { key: 'r2', when: 'Sundays', title: 'Clean the litter box', keep: true },
    ],
  },
  {
    title: 'Packing list',
    rows: [
      { key: 't1', title: 'Carrier', keep: true },
      { key: 't2', title: 'Two toys', keep: false },
    ],
  },
]

const meta = {
  title: 'Care sheet/TripReview',
  component: TripReview,
  args: { petName: 'Milo', groups, onToggle: fn(), onAccept: fn(), onCancel: fn() },
} satisfies Meta<typeof TripReview>

export default meta
type Story = StoryObj<typeof meta>

export const All: Story = {}
export const CanEdit: Story = { args: { onEdit: fn() } }
export const OnlyThings: Story = { args: { groups: [groups[2]] } }
export const NothingTicked: Story = { args: { groups: [{ title: 'Packing list', rows: [{ key: 't1', title: 'Carrier', keep: false }] }] } }
