import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { DatesAway } from './DatesAway'

const meta = {
  title: 'Care sheet/DatesAway',
  component: DatesAway,
  args: { onOpen: fn(), onClear: fn() },
} satisfies Meta<typeof DatesAway>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {}
export const On: Story = { args: { range: 'Fri, Dec 5 – Tue, Dec 9', days: 5 } }
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
