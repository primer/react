import {TriangleDownIcon} from '@primer/octicons-react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {Button, IconButton} from '../Button'
import ButtonGroup from '../ButtonGroup'
import {Anchor, Root, Target} from './AnchorPosition'
import {Close, Popover, Root as PopoverRoot, Trigger} from './Popover'

const meta: Meta = {
  title: 'Base/Components/AnchorPosition/Examples',
}

export default meta

type Story = StoryObj<typeof meta>

function SplitButton() {
  const [status, setStatus] = useState('')
  const dropdownButton = (
    // eslint-disable-next-line primer-react/a11y-remove-disable-tooltip -- The tooltip's auto popover can dismiss the actions popover.
    <IconButton icon={TriangleDownIcon} aria-label="More save options" variant="primary" unsafeDisableTooltip />
  )

  return (
    <PopoverRoot>
      <Root>
        <ButtonGroup role="group" aria-label="Save actions">
          <Button
            variant="primary"
            onClick={() => {
              setStatus('Changes saved')
            }}
          >
            Save changes
          </Button>
          <Anchor render={<Trigger render={dropdownButton} />} />
        </ButtonGroup>
        <Target
          alignment="end"
          render={
            <Popover
              style={{
                padding: 'var(--base-size-8)',
                border: 'var(--borderWidth-thin) solid var(--borderColor-default)',
                borderRadius: 'var(--borderRadius-medium)',
                backgroundColor: 'var(--bgColor-default)',
                boxShadow: 'var(--shadow-floating-small)',
              }}
            >
              <Close
                onClick={() => {
                  setStatus('Draft saved')
                }}
                render={<Button>Save as draft</Button>}
              />
            </Popover>
          }
        />
        <p role="status">{status}</p>
      </Root>
    </PopoverRoot>
  )
}

export const SplitButtonAnchoredToTrigger: Story = {
  render: () => {
    return <SplitButton />
  },
}
