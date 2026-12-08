import type { Meta, StoryObj } from '@storybook/react-vite'
import { SPECIES } from '../data/types'
import { speciesLabel } from '../lib/species'
import { PetSticker } from './PetSticker'

const COLORS = ['cream', 'butter', 'ginger', 'cocoa', 'slate', 'charcoal', 'lavender', 'mint', 'pink', 'ocean'] as const

const meta = {
  title: 'Boo & Brand/PetSticker',
  component: PetSticker,
  args: { species: 'dog', color: 'butter', edge: true, tight: false },
  argTypes: {
    species: { control: 'select', options: SPECIES },
    color: { control: 'select', options: COLORS },
  },
  decorators: [(Story) => <div className="size-[160px]">{Story()}</div>],
} satisfies Meta<typeof PetSticker>

export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}

/** All 17 species, 72, each in a colour. */
export const AllSpecies: Story = {
  decorators: [(Story) => <div className="w-[340px]">{Story()}</div>],
  render: () => (
    <div className="grid grid-cols-4 gap-12">
      {SPECIES.map((s, i) => (
        <div key={s} className="flex flex-col items-center gap-4">
          <span className="block size-[72px]">
            <PetSticker species={s} color={COLORS[i % COLORS.length]} />
          </span>
          <span className="text-caption text-text-secondary">{speciesLabel(s)}</span>
        </div>
      ))}
    </div>
  ),
}

/** The ten colours on one species. */
export const Colours: Story = {
  decorators: [(Story) => <div className="w-[340px]">{Story()}</div>],
  render: (args) => (
    <div className="grid grid-cols-5 gap-8">
      {COLORS.map((c) => (
        <span key={c} className="block size-[60px]">
          <PetSticker species={args.species} color={c} />
        </span>
      ))}
    </div>
  ),
}

/** Small sizes: 40 with the edge, 24 and 20 without. */
export const Small: Story = {
  decorators: [(Story) => <div className="w-[340px]">{Story()}</div>],
  render: (args) => (
    <div className="flex items-end gap-12">
      <span className="block size-avatar-40"><PetSticker {...args} /></span>
      <span className="block size-icon-24"><PetSticker {...args} edge={false} /></span>
      <span className="block size-icon-20"><PetSticker {...args} edge={false} /></span>
    </div>
  ),
}
