import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { PackingList } from './PackingList'

const rows = [
  { id: 'food', title: 'Food · 8 days', from: 'From routine', packed: true },
  { id: 'med', title: 'Apoquel 16 mg', from: 'From meds', packed: true },
  { id: 'papers', title: 'Vaccine papers', from: 'From papers', packed: false },
  { id: 'leash', title: 'Leash and harness', packed: false },
  { id: 'bed', title: 'Bed', packed: false },
]

const meta = {
  title: 'Care sheet/PackingList',
  component: PackingList,
  args: { kind: 'dog', rows, ideas: ['Bowls', 'Favorite toy', 'Treats', 'Poop bags'], onToggle: fn(), onOpen: fn(), onAdd: fn() },
} satisfies Meta<typeof PackingList>

export default meta
type Story = StoryObj<typeof meta>

export const List: Story = {}
export const Empty: Story = { args: { rows: [], ideas: ['Leash and harness', 'Bowls', 'Bed', 'Favorite toy', 'Treats', 'Poop bags', 'Crate'] } }
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { args: { 'data-state': 'focus' } }
