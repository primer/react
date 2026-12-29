import preview from '../../../.storybook/preview'
import {useState, useRef} from 'react'
import {Button} from '../../Button'
import Text from '../../Text'
import {Banner} from '../../Banner'
import {default as Dialog} from './Dialog'

/* Dialog Version 1*/

const meta = preview.meta({
  title: 'Deprecated/Components/DialogV1',
  component: Dialog,
})

export const Default = meta.story(() => {
  const [isOpen, setIsOpen] = useState(false)
  const returnFocusRef = useRef(null)
  return (
    <div>
      <div style={{marginBottom: 'var(--stack-gap-normal)'}}>
        <Banner
          title="This component is deprecated"
          description="We recommend using Dialog instead."
          variant="warning"
        />
      </div>
      <Button data-testid="trigger-button" ref={returnFocusRef} onClick={() => setIsOpen(true)}>
        Show Dialog
      </Button>
      <Dialog
        returnFocusRef={returnFocusRef}
        isOpen={isOpen}
        onDismiss={() => setIsOpen(false)}
        aria-labelledby="header"
      >
        <div data-testid="inner">
          <Dialog.Header id="header">Title</Dialog.Header>
          <div style={{padding: 'var(--stack-gap-normal)'}}>
            <Text>Some content</Text>
          </div>
        </div>
      </Dialog>
    </div>
  )
})
