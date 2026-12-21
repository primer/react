import preview from '../../.storybook/preview'
import {Button} from '../Button'
import Link from '../Link'
import {Banner} from '../Banner'
import Tooltip from './Tooltip'
import classes from './Tooltip.stories.module.css'

/* Tooltip v1 */

const meta = preview.meta({
  title: 'Deprecated/Components/Tooltip',
  component: Tooltip,
})

export const Default = meta.story(() => (
  <>
    <div className={classes.BannerContainer}>
      <Banner
        title="Planned for deprecation"
        description={
          <div data-a11y-link-underlines="true">
            There are plans to deprecate this component in a future release. We recommend using{' '}
            <Link inline={true} href="/react/storybook/?path=/story/components-tooltipv2--default">
              Tooltip
            </Link>{' '}
            instead.
          </div>
        }
        variant="warning"
      />
    </div>
    <div className={classes.PaddedContainer}>
      <Tooltip aria-label="Hello, Tooltip!">
        <Button>Hover me</Button>
      </Tooltip>
    </div>
  </>
))
