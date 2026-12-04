import preview from '../../.storybook/preview'
import {Button} from '../Button'
import {Tooltip} from './Tooltip'
import classes from './Tooltip.stories.module.css'

const meta = preview.meta({
  title: 'Components/TooltipV2',
  component: Tooltip,
})

// Description type, north direction by default
export const Default = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="This change can't be undone.">
      <Button>Delete</Button>
    </Tooltip>
  </div>
))

export const DefaultWithParts = meta.story({
  name: 'Default (With Parts)',
  render: () => (
    <div className={classes.PaddedContainer}>
      <Tooltip.Root>
        <Tooltip.Trigger>Delete</Tooltip.Trigger>
        <Tooltip.Popup>This change can&apos;t be undone.</Tooltip.Popup>
      </Tooltip.Root>
    </div>
  ),
  play: async ({userEvent}) => {
    await userEvent.tab()
  },
})
