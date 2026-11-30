import type { Meta, StoryObj } from '@storybook/react-vite'
import { bella, rocky } from '../stories/fixtures'
import rockyCut from '../stories/rocky-cut.png?inline'
import { PackCard } from './PackCard'

const meta = {
  title: 'Pets/PackCard',
  component: PackCard,
  args: {
    pet: { ...rocky, photo: rockyCut },
    subtitle: 'Dog · Beagle',
    stats: [
      { value: '7 years', label: 'Age' },
      { value: '24.6 lb', label: 'Weight' },
      { value: 'No. 3', label: 'In the pack' },
    ],
  },
  decorators: [(Story) => <div className="px-24 pt-24 pb-48">{Story()}</div>],
} satisfies Meta<typeof PackCard>

export default meta
type Story = StoryObj<typeof meta>

/** A cut-out pet pops up over the card's top edge (iPhone, iOS 17+). */
export const CutOut: Story = {}
/** The arrival motion, as on Welcome to the pack. */
export const Arriving: Story = { args: { animated: true } }
/** A plain photo (older iOS, the web, no pet found in the photo) fills the card's top. */
export const PlainPhoto: Story = { args: { pet: rocky } }
/** No photo: the species drawing on the pet's colour. */
export const NoPhoto: Story = { args: { pet: bella, subtitle: 'Dog · Golden Retriever', stats: [{ value: 'No. 5', label: 'In the pack' }] } }
/** A long name and only the place in the pack. */
export const LongName: Story = { args: { pet: { ...rocky, photo: rockyCut, name: 'Sir Barkington the Third' }, stats: [{ value: 'No. 1', label: 'In the pack' }] } }
