import preview from '../../.storybook/preview'
import {CopilotIcon, GitPullRequestIcon} from '@primer/octicons-react'
import {action} from 'storybook/actions'
import {expect, fn} from 'storybook/test'
import React from 'react'
import {Banner} from '../Banner'
import {Banner as StableBanner} from '..'
import {FeatureFlags} from '../FeatureFlags'
import Link from '../Link'
import {Dialog} from '../Dialog'
import {Stack} from '../Stack'
import Heading from '../Heading'

const meta = preview.meta({
  title: 'Components/Banner/Features',
  component: Banner,
})

export const Critical = meta.story(() => {
  return (
    <Banner
      title="Critical"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      variant="critical"
    />
  )
})

export const Info = meta.story(() => {
  return (
    <Banner
      title="Info"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="info"
    ></Banner>
  )
})

export const Success = meta.story(() => {
  return (
    <Banner
      title="Success"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="success"
    />
  )
})

export const Upsell = meta.story(() => {
  return (
    <Banner
      title="Upsell"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="upsell"
    />
  )
})

export const Warning = meta.story(() => {
  return (
    <Banner
      title="Warning"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="warning"
    />
  )
})

export const Dismiss = meta.story(() => {
  return (
    <Banner
      title="Notice"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
    />
  )
})

export const DismissWithActions = meta.story(() => {
  return (
    <Banner
      title="Notice"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      primaryAction={<Banner.PrimaryAction>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction>Button</Banner.SecondaryAction>}
    />
  )
})

export const WithHiddenTitle = meta.story(() => {
  return (
    <Banner
      title="Warning"
      hideTitle
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      variant="warning"
    />
  )
})

export const WithHiddenTitleAndActions = meta.story(() => {
  return (
    <Banner
      title="Warning"
      hideTitle
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      variant="warning"
      primaryAction={<Banner.PrimaryAction>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction>Button</Banner.SecondaryAction>}
    />
  )
})

export const DismissibleWithHiddenTitleAndActions = meta.story(() => {
  return (
    <Banner
      title="Two-factor authentication required"
      hideTitle
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="warning"
      primaryAction={<Banner.PrimaryAction>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction>Button</Banner.SecondaryAction>}
    />
  )
})

export const DismissibleWithHiddenTitleAndSecondaryAction = meta.story(() => {
  return (
    <Banner
      title="Warning"
      hideTitle
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="warning"
      secondaryAction={<Banner.SecondaryAction leadingVisual={GitPullRequestIcon}>Button</Banner.SecondaryAction>}
    />
  )
})

export const WithActions = meta.story(() => {
  return (
    <Banner
      title="Warning"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#">
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      primaryAction={<Banner.PrimaryAction>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction>Button</Banner.SecondaryAction>}
      variant="warning"
    />
  )
})

export const CustomIcon = meta.story(() => {
  return (
    <Banner
      title="Upsell"
      description="An example banner with a custom icon"
      leadingVisual={<CopilotIcon />}
      onDismiss={action('onDismiss')}
      variant="upsell"
    />
  )
})

export const FlushInsideDialog = meta.story(() => {
  const onDialogClose = React.useCallback(() => {}, [])

  return (
    <Dialog
      title="Add issue fields"
      onClose={onDialogClose}
      height="small"
      renderBody={({children}) => {
        // custom renderBody to remove default padding from body and move it to the child after banner
        return <div style={{padding: 0}}>{children}</div>
      }}
    >
      <Banner
        title="Something went wrong loading custom fields."
        description="Please try again."
        variant="critical"
        actionsLayout="inline"
        primaryAction={<Banner.PrimaryAction onClick={action('Try again')}>Try again</Banner.PrimaryAction>}
        flush
      />
      <div style={{padding: 'var(--base-size-16)'}}>rest of the dialog content goes here</div>
    </Dialog>
  )
})

export const ActionsLayoutStacked = meta.story(() => {
  return (
    <Stack gap="spacious">
      <Stack style={{maxWidth: '320px'}}>
        <Heading variant="small" as="h3">
          Mobile (320px)
        </Heading>
        <Banner
          title="Actions Layout: Stacked"
          aria-label="Actions Layout Stacked Mobile"
          description="Actions are displayed in a vertical stack on both mobile and desktop."
          variant="info"
          actionsLayout="stacked"
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary Action</Banner.PrimaryAction>}
          secondaryAction={
            <Banner.SecondaryAction onClick={action('Secondary')}>Secondary Action</Banner.SecondaryAction>
          }
        />
        <Banner
          title="Actions Layout: Stacked"
          aria-label="Actions Layout Stacked Mobile Dismissible"
          description="Actions are displayed in a vertical stack on both mobile and desktop."
          variant="info"
          actionsLayout="stacked"
          onDismiss={action('onDismiss')}
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary Action</Banner.PrimaryAction>}
          secondaryAction={
            <Banner.SecondaryAction onClick={action('Secondary')}>Secondary Action</Banner.SecondaryAction>
          }
        />
      </Stack>

      <Stack style={{maxWidth: '768px'}}>
        <Heading variant="small" as="h3">
          Desktop (768px)
        </Heading>
        <Banner
          title="Actions Layout: Stacked"
          aria-label="Actions Layout Stacked Desktop"
          description="Actions are displayed in a vertical stack on both mobile and desktop."
          variant="info"
          actionsLayout="stacked"
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary Action</Banner.PrimaryAction>}
          secondaryAction={
            <Banner.SecondaryAction onClick={action('Secondary')}>Secondary Action</Banner.SecondaryAction>
          }
        />
        <Banner
          title="Actions Layout: Stacked"
          aria-label="Actions Layout Stacked Desktop Dismissible"
          description="Actions are displayed in a vertical stack on both mobile and desktop."
          variant="info"
          actionsLayout="stacked"
          onDismiss={action('onDismiss')}
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary Action</Banner.PrimaryAction>}
          secondaryAction={
            <Banner.SecondaryAction onClick={action('Secondary')}>Secondary Action</Banner.SecondaryAction>
          }
        />
      </Stack>
    </Stack>
  )
})

export const ActionsLayoutInline = meta.story(() => {
  return (
    <Stack gap="spacious">
      <Stack style={{maxWidth: '320px'}}>
        <Heading variant="small" as="h3">
          Mobile (320px)
        </Heading>
        <Banner
          title="A short title"
          aria-label="Actions Layout Inline Mobile"
          description="A very short message."
          variant="warning"
          actionsLayout="inline"
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary</Banner.PrimaryAction>}
        />
        <Banner
          title="A short title"
          aria-label="Actions Layout Inline Mobile Dismissible"
          description="A very short message."
          variant="warning"
          actionsLayout="inline"
          onDismiss={action('onDismiss')}
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary</Banner.PrimaryAction>}
        />
      </Stack>

      <Stack style={{maxWidth: '768px'}}>
        <Heading variant="small" as="h3">
          Desktop (768px)
        </Heading>
        <Banner
          title="A short title"
          aria-label="Actions Layout Inline Desktop"
          description="A very short message."
          variant="warning"
          actionsLayout="inline"
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary</Banner.PrimaryAction>}
          secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Secondary</Banner.SecondaryAction>}
        />
        <Banner
          title="A short title"
          aria-label="Actions Layout Inline Desktop Dismissible"
          description="A very short message."
          variant="warning"
          actionsLayout="inline"
          onDismiss={action('onDismiss')}
          primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Primary</Banner.PrimaryAction>}
          secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Secondary</Banner.SecondaryAction>}
        />
      </Stack>
    </Stack>
  )
})

export const WrappingActions = meta.story(() => {
  return (
    <Stack style={{maxWidth: '320px'}}>
      <Banner
        title="Short action labels"
        description="Actions that fit stay on one row."
        actionsLayout="stacked"
        primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Upgrade</Banner.PrimaryAction>}
        secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Compare plans</Banner.SecondaryAction>}
      />
      <Banner
        title="Long action labels"
        description="Actions that don't fit wrap onto the next row."
        actionsLayout="stacked"
        primaryAction={
          <Banner.PrimaryAction onClick={action('Primary')}>Upgrade to GitHub Enterprise</Banner.PrimaryAction>
        }
        secondaryAction={
          <Banner.SecondaryAction onClick={action('Secondary')}>Compare all available plans</Banner.SecondaryAction>
        }
      />
    </Stack>
  )
})

export const LongContent = meta.story({
  args: {onDismiss: fn()},
  render: ({onDismiss}) => (
    <Stack gap="spacious">
      <div style={{maxWidth: 320}}>
        <Banner
          title="Deployment failed"
          description="https://example.com/organization/repository/actions/runs/52343692181/artifacts/deployment_logs_production_2026_12_28_attempt_3.zip"
          variant="critical"
        />
      </div>
      <div style={{maxWidth: 518}}>
        <Banner
          title="Protect your branches"
          description="Users now have to turn on two-factor authentication to change a protected branch."
          primaryAction={<Banner.PrimaryAction onClick={onDismiss}>Add branch ruleset</Banner.PrimaryAction>}
          secondaryAction={<Banner.SecondaryAction>Add classic branch protection rule</Banner.SecondaryAction>}
        />
      </div>
    </Stack>
  ),
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Add branch ruleset'}))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
})

export const WithPartsFlag = meta.story(() => {
  return (
    <FeatureFlags flags={{primer_react_banner_parts: true}}>
      <StableBanner
        primaryAction={<StableBanner.PrimaryAction onClick={action('Continue')}>Continue</StableBanner.PrimaryAction>}
      >
        <StableBanner.Title>Account notice</StableBanner.Title>
        <StableBanner.Description>Review your account settings.</StableBanner.Description>
      </StableBanner>
    </FeatureFlags>
  )
})
