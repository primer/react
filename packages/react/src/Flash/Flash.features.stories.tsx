import preview from '../../.storybook/preview'
import Flash from './Flash'
import {AlertIcon, CheckCircleIcon, InfoIcon, XIcon} from '@primer/octicons-react'
import {Button, IconButton} from '../Button'
import Link from '../Link'
import classes from './Flash.features.stories.module.css'

const meta = preview.meta({
  title: 'Deprecated/Components/Flash/Features',
  component: Flash,
})

export const Success = meta.story(() => (
  <Flash
    variant="success"
    style={{
      display: 'grid',
      gridTemplateColumns: 'min-content 1fr minmax(0, auto)',
      gridTemplateAreas: `'visual message actions'`,
    }}
  >
    <div className={classes.Visual}>
      <CheckCircleIcon aria-label="Success" />
    </div>
    <div className={classes.Message}>Success</div>
  </Flash>
))

export const Danger = meta.story(() => (
  <Flash
    variant="danger"
    style={{
      display: 'grid',
      gridTemplateColumns: 'min-content 1fr minmax(0, auto)',
      gridTemplateAreas: `'visual message actions'`,
    }}
  >
    <div className={classes.Visual}>
      <InfoIcon aria-label="Danger" />
    </div>
    <div className={classes.Message}>Danger</div>
  </Flash>
))

export const Warning = meta.story(() => (
  <Flash
    variant="warning"
    style={{
      display: 'grid',
      gridTemplateColumns: 'min-content 1fr minmax(0, auto)',
      gridTemplateAreas: `'visual message actions'`,
    }}
  >
    <div className={classes.Visual}>
      <AlertIcon aria-label="Warning" />
    </div>
    <div className={classes.Message}>Warning</div>
  </Flash>
))

export const Full = meta.story(() => (
  <Flash
    full
    style={{
      display: 'grid',
      gridTemplateColumns: 'min-content 1fr minmax(0, auto)',
      gridTemplateAreas: `'visual message actions'`,
    }}
  >
    <div className={classes.Visual}>
      <InfoIcon aria-label="Info" />
    </div>
    <div className={classes.Message}>Full</div>
  </Flash>
))

export const WithIconAndAction = meta.story(() => (
  <Flash className={classes.WithIconAndAction}>
    <div className={classes.Visual}>
      <InfoIcon aria-label="Info" />
    </div>
    <div className={classes.Message}>
      This is a flash message with an icon and an action.
      <Link href="/"> Learn more.</Link>
    </div>
    <div className={classes.ActionsResponsive}>
      <Button>Join waitlist</Button>
    </div>
  </Flash>
))

export const WithIconActionDismiss = meta.story(() => (
  <Flash className={classes.WithIconActionDismiss}>
    <div className={classes.Visual}>
      <InfoIcon aria-label="Info" />
    </div>
    <div className={classes.Message}>
      This is a flash message with an icon and an action.
      <Link href="/"> Learn more.</Link>
    </div>
    <div className={classes.ActionsResponsive}>
      <Button>Join waitlist</Button>
    </div>
    <div className={classes.Close}>
      <IconButton variant="invisible" icon={XIcon} aria-label="Dismiss" />
    </div>
  </Flash>
))
