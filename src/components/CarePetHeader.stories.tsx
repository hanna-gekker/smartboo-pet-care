import type { Meta, StoryObj } from '@storybook/react-vite'
import { rocky, bella } from '../stories/fixtures'
import { CarePetHeader } from './CarePetHeader'

const meta = {
  title: 'Care sheet/CarePetHeader',
  component: CarePetHeader,
  args: { pet: rocky, color: 'ocean', meta: 'Dog · Beagle · 7 yrs · 24.6 lb' },
} satisfies Meta<typeof CarePetHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Photo: Story = {}
/** No photo: the species drawing in the pet's colour. */
export const NoPhoto: Story = { args: { pet: bella, color: 'butter', meta: 'Dog · Golden Retriever' } }
