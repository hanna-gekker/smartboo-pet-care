import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import rockyCut from '../stories/rocky-cut.png?inline'
import { PaperTile } from './PaperTile'

const meta = {
  title: 'Patterns/PaperTile',
  component: PaperTile,
  args: { title: 'Vaccine certificate', meta: 'Rocky · May 6', onOpen: fn() },
  decorators: [(Story) => <div className="w-[170px]">{Story()}</div>],
} satisfies Meta<typeof PaperTile>
export default meta
type Story = StoryObj<typeof meta>

/** No picture (a PDF, or a paper from before originals were kept): a sheet with the icon for the kind of paper */
export const NoPicture: Story = { args: { icon: 'syringe' } }
export const Invoice: Story = { args: { title: 'Invoice · $148.00', icon: 'bag' } }
export const VisitSummary: Story = { args: { title: 'Visit summary', icon: 'stethoscope' } }
export const LabResults: Story = { args: { title: 'Lab results', icon: 'heart-pulse' } }
export const Prescription: Story = { args: { title: 'Prescription', icon: 'pill' } }
/** Any other title: the plain file icon */
export const OtherPaper: Story = { args: { title: 'Spay surgery discharge', meta: 'Cleo · Jul 30' } }
/** A PDF: a tiny "PDF" on the sheet */
export const Pdf: Story = { args: { title: 'Visit summary', icon: 'stethoscope', pdf: true } }
/** With the kept photo: unchanged */
export const WithPicture: Story = { args: { picture: rockyCut } }
export const LongTitle: Story = { args: { title: 'Visit summary and discharge instructions', meta: 'Cleo · Oct 12, 2025' } }
export const Pressed: Story = { args: { icon: 'syringe' }, parameters: { pseudo: { active: ['button'] } } }
export const Focus: Story = { args: { icon: 'syringe' }, parameters: { pseudo: { focusVisible: ['button'] } } }
