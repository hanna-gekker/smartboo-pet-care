import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { ActionTile } from './ActionTile'

const meta = {
  title: 'Core/ActionTile',
  component: ActionTile,
  args: { icon: 'paw', label: 'Pet sitter', onClick: fn() },
} satisfies Meta<typeof ActionTile>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
/** Pet folder · Share with: one tile per record, in a row that swipes. */
export const Row: Story = {
  render: (args) => (
    <div className="swipe-row flex w-[358px] gap-8 py-4">
      <ActionTile {...args} icon="home" label="Boarding" />
      <ActionTile {...args} icon="paw" label="Pet sitter" />
      <ActionTile {...args} icon="stethoscope" label="New vet" />
      <ActionTile {...args} icon="file-text" label="Insurance" />
      <ActionTile {...args} icon="shield-alert" label="Emergency" />
    </div>
  ),
}
