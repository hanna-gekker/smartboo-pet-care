import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { RoutineCard } from './RoutineCard'

const days = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue']

const meta = {
  title: 'Care sheet/RoutineCard',
  component: RoutineCard,
  args: { when: '6 PM', title: 'Dinner', detail: '1 cup of kibble', onClick: fn() },
  decorators: [(Story) => <div className="w-[358px]">{Story()}</div>],
} satisfies Meta<typeof RoutineCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithPhoto: Story = { args: { when: '7:30 AM', title: 'Breakfast', detail: '1 cup of kibble, the blue bowl', photo: '/pets/rocky.jpg' } }
/** With dates: a box on the days it is due, a dash on the others. */
export const WithDates: Story = { args: { when: '8 PM', title: 'Brush teeth', detail: 'Toothbrush in the bathroom basket', days: days.map((d, i) => ({ label: d, name: d, on: i % 2 === 1 })) } }
/** More than seven days: the strip swipes. */
export const LongStay: Story = { args: { days: Array.from({ length: 12 }, (_, i) => ({ label: ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'][i % 7], name: `Day ${i + 1}`, on: true })) } }
export const MedsNow: Story = { args: { icon: 'pill', when: '9 AM · Every day', title: 'Apoquel 16 mg', detail: 'until Dec 19', note: 'Filled in from Rocky’s meds.', onClick: undefined } }
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
