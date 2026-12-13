import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { TripAskForm } from './TripAsk'

const meta = {
  title: 'Care sheet/TripAsk',
  component: TripAskForm,
  args: { label: 'Tell Boo about the trip', placeholder: 'We’re away Dec 14 to 21. Breakfast at 7:30, one cup of kibble. Bring his bed and leash.', value: '', onChange: fn(), onSend: fn(), onTalk: fn() },
} satisfies Meta<typeof TripAskForm>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Typed: Story = { args: { value: 'We leave Dec 14 and are back Dec 21. Dinner at 6pm, half a can. Bring his carrier.' } }
export const Listening: Story = { args: { value: 'We leave Dec 14', listening: true } }
export const Reading: Story = { args: { value: 'We leave Dec 14 and are back Dec 21.', busy: true } }
export const WithLanguage: Story = {
  args: { languages: [{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }], language: 'ru-RU', onLanguage: fn() },
}
export const NoMic: Story = { args: { onTalk: undefined } }
