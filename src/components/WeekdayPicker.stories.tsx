import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { WeekdayPicker } from './WeekdayPicker'

const meta = {
  title: 'Care sheet/WeekdayPicker',
  component: WeekdayPicker,
  args: { label: 'Which day', value: [0], onChange: fn() },
} satisfies Meta<typeof WeekdayPicker>

export default meta
type Story = StoryObj<typeof meta>

/** Every week: one day. */
export const OneDay: Story = {}
/** Some days: several. */
export const SomeDays: Story = { args: { label: 'Which days', multiple: true, value: [1, 4] } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button[aria-label="Monday"]'] } } }
