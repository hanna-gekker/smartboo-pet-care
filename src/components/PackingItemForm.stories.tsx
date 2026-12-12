import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { PackingItemForm } from './PackingItemForm'

const meta = {
  title: 'Care sheet/PackingItemForm',
  component: PackingItemForm,
  args: { title: 'Leash and harness', isNew: false, onSave: fn(), onDelete: fn() },
} satisfies Meta<typeof PackingItemForm>

export default meta
type Story = StoryObj<typeof meta>

export const Edit: Story = {}
export const New: Story = { args: { title: '', isNew: true } }
export const FromTheApp: Story = { args: { title: 'Food · 8 days', from: 'From routine' } }
