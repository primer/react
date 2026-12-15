import preview from '../../.storybook/preview'
import {Button} from '../Button'
import {Tooltip} from './Tooltip'
import classes from './Tooltip.dev.stories.module.css'

const meta = preview.meta({
  title: 'Components/TooltipV2/Dev',
  component: Tooltip,
})

// Description type, north direction by default
export const Default = meta.story(() => (
  <div className={classes.PaddedContainer}>
    <Tooltip text="This tooltip has a red background and a larger font size." className={classes.Popover}>
      <Button>Delete</Button>
    </Tooltip>
  </div>
))
