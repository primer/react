import type {Meta, StoryObj} from '@storybook/react-vite'
import type {CSSProperties} from 'react'
import {Button} from '../Button'
import {Popover, Root, Trigger} from './Popover'
import {Popover as TooltipPopover, Root as TooltipRoot, Trigger as TooltipTrigger} from './Tooltip'

const meta: Meta = {
  title: 'Base/Components/Tooltip/Dev',
}

export default meta

type Story = StoryObj<typeof meta>

const tooltipStyle: CSSProperties = {
  padding: 'var(--base-size-8)',
  color: 'var(--fgColor-onEmphasis)',
  backgroundColor: 'var(--bgColor-emphasis)',
  borderRadius: 'var(--borderRadius-medium)',
}

export const InsidePopover: Story = {
  render: () => {
    return (
      <Root>
        <Trigger render={<Button>Open share options</Button>} />
        <Popover>
          <TooltipRoot>
            <TooltipTrigger render={<Button>Copy link</Button>} />
            <TooltipPopover placement="end" style={tooltipStyle}>
              Copies the link to your clipboard
            </TooltipPopover>
          </TooltipRoot>
        </Popover>
      </Root>
    )
  },
}

export const SharedDelay: Story = {
  render: () => {
    return (
      <>
        <p>Hover over a button for one second, then move straight to the next button. Its tooltip opens immediately.</p>
        <div style={{display: 'flex', gap: 'var(--base-size-8)'}}>
          <TooltipRoot delayMs={1000}>
            <TooltipTrigger render={<Button>Copy</Button>} />
            <TooltipPopover placement="below" style={tooltipStyle}>
              Copy the link
            </TooltipPopover>
          </TooltipRoot>
          <TooltipRoot delayMs={1000}>
            <TooltipTrigger render={<Button>Share</Button>} />
            <TooltipPopover placement="below" style={tooltipStyle}>
              Share the link
            </TooltipPopover>
          </TooltipRoot>
        </div>
      </>
    )
  },
}
