import preview from '../../../.storybook/preview'
import {useState} from 'react'
import type {ComponentProps} from '../../utils/types'
import UnderlinePanels from './UnderlinePanels'
import {AnchoredOverlay} from '../../AnchoredOverlay'
import {Button} from '../../Button'

const meta = preview.type<{args: Omit<ComponentProps<typeof UnderlinePanels>, 'children'>}>().meta({
  title: 'Experimental/Components/UnderlinePanels/Dev',
  component: UnderlinePanels,
  args: {
    children: null,
  },
  subcomponents: {Tab: UnderlinePanels.Tab, Panel: UnderlinePanels.Panel},
})

export const Default = meta.story(() => (
  <UnderlinePanels aria-label="Select a tab">
    <UnderlinePanels.Tab>Tab 1</UnderlinePanels.Tab>
    <UnderlinePanels.Tab>Tab 2</UnderlinePanels.Tab>
    <UnderlinePanels.Tab>Tab 3</UnderlinePanels.Tab>
    <UnderlinePanels.Panel>Panel 1</UnderlinePanels.Panel>
    <UnderlinePanels.Panel>Panel 2</UnderlinePanels.Panel>
    <UnderlinePanels.Panel>Panel 3</UnderlinePanels.Panel>
  </UnderlinePanels>
))

export const SingleTabPlayground = meta
  .type<{
    args: Omit<ComponentProps<typeof UnderlinePanels.Tab>, 'children'>
  }>()
  .story({
    render: args => {
      return (
        <UnderlinePanels aria-label="Select a tab">
          <UnderlinePanels.Tab {...args}>Users</UnderlinePanels.Tab>
          <UnderlinePanels.Panel>Users Panel</UnderlinePanels.Panel>
        </UnderlinePanels>
      )
    },
    args: {
      'aria-selected': true,
      counter: '14K',
      children: 'Users',
    },
    argTypes: {
      'aria-selected': {
        control: {
          type: 'boolean',
        },
      },
      counter: {
        control: {
          type: 'text',
        },
      },
    },
  })

export const InOverlay = meta.story(() => {
  const [open, setOpen] = useState(false)

  return (
    <AnchoredOverlay
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      renderAnchor={props => <Button {...props}>Open panels</Button>}
      overlayProps={{role: 'dialog', 'aria-modal': true, 'aria-label': 'Select a tab', style: {width: '320px'}}}
      focusZoneSettings={{disabled: true}}
    >
      <UnderlinePanels aria-label="Select a tab">
        <UnderlinePanels.Tab aria-selected={true}>Tab 1</UnderlinePanels.Tab>
        <UnderlinePanels.Tab>Tab 2</UnderlinePanels.Tab>
        <UnderlinePanels.Tab>Tab 3</UnderlinePanels.Tab>
        <UnderlinePanels.Panel>Panel 1</UnderlinePanels.Panel>
        <UnderlinePanels.Panel>Panel 2</UnderlinePanels.Panel>
        <UnderlinePanels.Panel>Panel 3</UnderlinePanels.Panel>
      </UnderlinePanels>
    </AnchoredOverlay>
  )
})
