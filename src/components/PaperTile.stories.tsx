import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { PaperTile } from './PaperTile'

const meta = {
  title: 'Patterns/PaperTile',
  component: PaperTile,
  args: { title: 'Vaccine certificate', meta: 'Rocky · May 6', onOpen: fn() },
  decorators: [(Story) => <div className="w-[170px]">{Story()}</div>],
} satisfies Meta<typeof PaperTile>
export default meta
type Story = StoryObj<typeof meta>

/** No picture: a PDF, or a paper from before originals were kept */
export const NoPicture: Story = {}
export const LongTitle: Story = { args: { title: 'Visit summary and discharge instructions', meta: 'Cleo · Oct 12, 2025' } }
export const Pressed: Story = { parameters: { pseudo: { active: ['button'] } } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
