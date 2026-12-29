import preview from '../../.storybook/preview'
import Heading from '../Heading'
import Popover from './Popover'
import Text from '../Text'
import {Button} from '../Button'
import React from 'react'

const meta = preview.meta({
  title: 'Components/Popover/Features',
  component: Popover,
})

export const CloseOnClickOutside = meta.story(() => {
  const [open, setOpen] = React.useState(true)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  return (
    <>
      <Button
        style={{marginLeft: 'auto', marginRight: 'auto', marginBottom: 'var(--base-size-4)'}}
        ref={buttonRef}
        onClick={() => setOpen(prev => !prev)}
      >
        Toggle Popover
      </Button>
      <Popover relative open={open} caret="top">
        <Popover.Content
          style={{marginTop: 'var(--base-size-8)'}}
          onClickOutside={() => setOpen(false)}
          ignoreClickRefs={[buttonRef]}
        >
          <Heading style={{fontSize: 'var(--text-title-size-small)'}}>Popover heading</Heading>
          <Text as="p">Message about popovers</Text>
          <Button>Got it!</Button>
        </Popover.Content>
      </Popover>
    </>
  )
})

export const CloseOnEscape = meta.story(() => {
  const [open, setOpen] = React.useState(true)

  return (
    <>
      <Button
        style={{marginLeft: 'auto', marginRight: 'auto', marginBottom: 'var(--base-size-4)'}}
        onClick={() => setOpen(prev => !prev)}
      >
        Toggle Popover
      </Button>
      <Popover relative open={open} caret="top">
        <Popover.Content style={{marginTop: 'var(--base-size-8)'}} onEscape={() => setOpen(false)}>
          <Heading style={{fontSize: 'var(--text-title-size-small)'}}>Popover heading</Heading>
          <Text as="p">Press Escape to dismiss this popover.</Text>
          <Button>Got it!</Button>
        </Popover.Content>
      </Popover>
    </>
  )
})
