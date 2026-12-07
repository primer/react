import preview from '../../.storybook/preview'
import {CopilotIcon, GitPullRequestIcon} from '@primer/octicons-react'
import {action} from 'storybook/actions'
import React from 'react'
import {Banner} from '../Banner'
import {FeatureFlags} from '../FeatureFlags'
import Link from '../Link'
import {Dialog} from '../Dialog'
import {Stack} from '../Stack'
import Heading from '../Heading'
import {expect, fn} from 'storybook/test'

const meta = preview.meta({
  title: 'Components/Banner/Features',
  component: Banner,
})

export const WithoutVisual = meta.story({
  render: args => <Banner {...args} />,
  args: {
    title: 'Protect your account',
    description: 'Enable two-factor authentication to add another layer of security.',
    leadingVisual: null,
    onDismiss: fn(),
  },
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Dismiss banner'}))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
})

export const ComposedWithoutVisual = meta.story({
  render: () => (
    <Banner.Root variant="warning" hasActions>
      <Banner.Container>
        <Banner.Content>
          <Banner.Title>Finish setting up your account</Banner.Title>
          <Banner.Description>Choose the next step when you are ready.</Banner.Description>
        </Banner.Content>
        <Banner.Actions>
          <Banner.PrimaryAction as="a" onClick={action('Primary')} href="#setup">
            Continue setup
          </Banner.PrimaryAction>
        </Banner.Actions>
      </Banner.Container>
    </Banner.Root>
  ),
})

export const CustomParts = meta.story({
  args: {onDismiss: fn()},
  render: ({onDismiss}) => (
    <Banner.Root
      onDismiss={onDismiss}
      variant="success"
      render={(props, state) => <section {...props} data-status={state.variant} />}
    >
      <Banner.Visual>
        <GitPullRequestIcon />
      </Banner.Visual>
      <Banner.Content as="article">
        <Banner.Title as="h3">Your pull request is ready</Banner.Title>
        <Banner.Description as="p">All required checks have passed.</Banner.Description>
      </Banner.Content>
      <Banner.Close render={<button type="button" aria-label="Hide pull request notification" />} />
    </Banner.Root>
  ),
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Hide pull request notification'}))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
})

export const ComposedHiddenTitleAndActions = meta.story({
  args: {onDismiss: fn()},
  render: ({onDismiss}) => (
    <Banner.Root hideTitle hasActions onDismiss={onDismiss}>
      <Banner.Container>
        <Banner.Content>
          <Banner.Title>Review your account</Banner.Title>
          <Banner.Description>Choose how you want to protect your account.</Banner.Description>
        </Banner.Content>
        <Banner.Actions
          primaryAction={
            <Banner.PrimaryAction as="a" onClick={action('Primary')} href="#settings">
              Open settings
            </Banner.PrimaryAction>
          }
          secondaryAction={
            <Banner.SecondaryAction as="a" onClick={action('Secondary')} href="#later">
              Remind me later
            </Banner.SecondaryAction>
          }
        />
      </Banner.Container>
      <Banner.Close />
    </Banner.Root>
  ),
  play: async ({canvas, userEvent, args}) => {
    await expect(canvas.getByRole('region', {name: 'Review your account'})).toBeVisible()
    await userEvent.click(canvas.getByRole('button', {name: 'Dismiss banner'}))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
})

export const Critical = meta.story(() => {
  return (
    <Banner
      title="Critical"
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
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
          <Link inline href="#" onClick={action('Link')}>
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
          <Link inline href="#" onClick={action('Link')}>
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      variant="warning"
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
    />
  )
})

export const DismissibleWithHiddenTitleAndActions = meta.story(() => {
  return (
    <Banner
      title="Warning"
      hideTitle
      description={
        <>
          GitHub users are{' '}
          <Link inline href="#" onClick={action('Link')}>
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="warning"
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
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
          <Link inline href="#" onClick={action('Link')}>
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      onDismiss={action('onDismiss')}
      variant="warning"
      secondaryAction={
        <Banner.SecondaryAction onClick={action('Secondary')} leadingVisual={GitPullRequestIcon}>
          Button
        </Banner.SecondaryAction>
      }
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
          <Link inline href="#" onClick={action('Link')}>
            now required
          </Link>{' '}
          to enable two-factor authentication as an additional security measure.
        </>
      }
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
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
  const onDialogClose = React.useCallback((gesture: 'close-button' | 'escape') => action('onClose')(gesture), [])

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

export const CenteredActionsWithHiddenTitle = meta.story(() => {
  return (
    <FeatureFlags flags={{primer_react_banner_center_hidden_title_actions: true}}>
      <Banner
        title="Repository access"
        hideTitle
        description="You no longer have access to this repository. Request access from an organization owner to continue reviewing its pull requests, issues, and discussions."
        primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Request access</Banner.PrimaryAction>}
        secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Learn more</Banner.SecondaryAction>}
        onDismiss={action('onDismiss')}
      />
    </FeatureFlags>
  )
})

export const WrappingActions = meta.story(() => {
  return (
    <div style={{maxWidth: '320px'}}>
      <Banner
        title="Upgrade your plan"
        description="Get more Actions minutes and storage."
        actionsLayout="stacked"
        primaryAction={
          <Banner.PrimaryAction onClick={action('Primary')}>Upgrade to GitHub Enterprise</Banner.PrimaryAction>
        }
        secondaryAction={
          <Banner.SecondaryAction onClick={action('Secondary')}>Compare all available plans</Banner.SecondaryAction>
        }
      />
    </div>
  )
})
