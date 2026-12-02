import type { Meta, StoryObj } from '@storybook/react-vite'
import rockyCut from '../stories/rocky-cut.png?inline'
import tankCut from '../stories/tank-cut.png?inline'
import { bella, rocky } from '../stories/fixtures'
import { PetCard } from './PetCard'

const meta = {
  title: 'Patterns/PetCard',
  component: PetCard,
  args: {
    pet: { ...rocky, photo: rockyCut },
    color: 'ocean',
    size: 'big',
    meta: 'Beagle · 7 y · 24 lb',
    nextUp: { label: '2 overdue', overdue: true },
    onClick: () => {},
  },
  argTypes: { size: { control: 'inline-radio', options: ['hero', 'big', 'compact'] } },
  decorators: [(Story) => <div className="w-[358px]">{Story()}</div>],
} satisfies Meta<typeof PetCard>

export default meta
type Story = StoryObj<typeof meta>

/** A sticker stands on the card's top edge, whole. */
export const Sticker: Story = {}
/** The only pet: the hero, with Next up and the last event. */
export const Hero: Story = { args: { size: 'hero', last: { when: '12 days ago', what: 'Started Apoquel' } } }
/** A plain photo fills the card's left part. */
export const Photo: Story = { args: { pet: { ...rocky, photo: '/pets/cleo.jpg', name: 'Cleo', species: 'cat' }, color: 'pink', meta: 'Bengal · 2 y · 9 lb', nextUp: { label: 'Ear recheck Dec 3', overdue: false } } }
/** No photo: the pet's colour with the species drawing. */
export const NoPhoto: Story = { args: { pet: { ...bella, photo: undefined }, color: 'mint', meta: 'Golden Retriever · 4 y', nextUp: { label: 'All good', overdue: false } } }
/** A sticker cut by the photo's edge: that side fades out. */
export const ClippedSticker: Story = { args: { pet: { ...rocky, name: 'Tank', species: 'fish', photo: tankCut }, meta: 'Clownfish · 1 y', nextUp: { label: 'All good', overdue: false } } }
/** Four or more pets: compact rows. */
export const Compact: Story = { args: { size: 'compact', meta: 'Beagle · 7 y' } }
export const Pressed: Story = { args: { 'data-state': 'pressed' } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
