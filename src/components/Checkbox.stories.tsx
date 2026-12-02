import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { Checkbox, RadioMark } from './Checkbox'

const meta = {
  title: 'Core/Checkbox',
  component: Checkbox,
  args: { checked: false, label: 'Ear drops', tone: 'default', onChange: fn() },
  argTypes: { tone: { control: 'inline-radio', options: ['default', 'waiting'] }, shape: { control: 'inline-radio', options: ['circle', 'square'] } },
} satisfies Meta<typeof Checkbox>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Checked: Story = { args: { checked: true } }
export const Waiting: Story = { args: { tone: 'waiting', label: 'Bloodwork recheck' } }
export const Pressed: Story = { parameters: { pseudo: { active: true } } }
export const Focus: Story = { parameters: { pseudo: { focusVisible: ['button'] } } }
export const Disabled: Story = { args: { disabled: true } }
/** A choice where several can be picked (Share · Pick pets): a square. */
export const Square: Story = { args: { shape: 'square', checked: true, label: 'Rocky' } }
export const SquareEmpty: Story = { args: { shape: 'square', label: 'Rocky' } }
export const SquareFocus: Story = { args: { shape: 'square', checked: true, label: 'Rocky' }, parameters: { pseudo: { focusVisible: ['button'] } } }
/** One choice of several (Share · Who is it for?): the Radio mark, only a picture (the row is the radio). */
export const Radio: Story = {
  render: () => (
    <div className="flex gap-16">
      <RadioMark checked={false} />
      <RadioMark checked />
    </div>
  ),
}
/** Tap it: done ⇄ not done. */
export const Interactive: Story = {
  render: function Interactive(args) {
    const [checked, setChecked] = useState(false)
    return <Checkbox {...args} checked={checked} onChange={setChecked} />
  },
}
