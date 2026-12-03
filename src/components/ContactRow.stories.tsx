import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from './Card'
import { ContactRow } from './ContactRow'

const meta = {
  title: 'Care sheet/ContactRow',
  component: ContactRow,
  args: { name: 'Dr. Lee · Paws & Claws', phone: '(415) 555-0142' },
  decorators: [(Story) => <Card variant="list" className="w-[358px] overflow-hidden">{Story()}</Card>],
} satisfies Meta<typeof ContactRow>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NoPhone: Story = { args: { name: 'Anna (owner)', phone: undefined } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
