import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { LanguagePick } from './LanguagePick'

const languages = [
  { value: 'en-US', label: 'English', code: 'EN' },
  { value: 'es-US', label: 'Español', code: 'ES' },
  { value: 'ru-RU', label: 'Русский', code: 'RU' },
]

const meta = {
  title: 'Boo/LanguagePick',
  component: LanguagePick,
  args: { languages, value: 'en-US', onChange: fn() },
} satisfies Meta<typeof LanguagePick>

export default meta
type Story = StoryObj<typeof meta>

export const English: Story = {}
export const Russian: Story = { args: { value: 'ru-RU' } }
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { args: { 'data-state': 'focus' } }
export const Disabled: Story = { args: { disabled: true } }
