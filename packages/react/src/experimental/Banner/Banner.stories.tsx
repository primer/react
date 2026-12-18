import preview from '../../../.storybook/preview'
import Link from '../../Link'
import {Banner} from '..'
import {PageLayout} from '../../PageLayout'
import {action} from 'storybook/actions'
import {CopilotIcon, GitPullRequestIcon} from '@primer/octicons-react'
import {expect, fn} from 'storybook/test'

const meta = preview.meta({
  title: 'Experimental/Components/Banner',
  component: Banner,
})

export const Default = meta.story(() => {
  return (
    <Banner
      onDismiss={action('onDismiss')}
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
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
    />
  )
})

export const DefaultWithParts = meta.story({
  name: 'Default (With Parts)',
  args: {onDismiss: fn()},
  render: ({onDismiss}) => (
    <Banner.Root hasActions onDismiss={onDismiss}>
      <Banner.Visual />
      <Banner.Container>
        <Banner.Content>
          <Banner.Title>Enable two-factor authentication</Banner.Title>
          <Banner.Description>Protect your account with an additional security measure.</Banner.Description>
        </Banner.Content>
        <Banner.Actions>
          <Banner.SecondaryAction onClick={action('Secondary')}>Remind me later</Banner.SecondaryAction>
          <Banner.PrimaryAction onClick={action('Primary')}>Enable now</Banner.PrimaryAction>
        </Banner.Actions>
      </Banner.Container>
      <Banner.Close />
    </Banner.Root>
  ),
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByLabelText('Dismiss banner'))
    await expect(args.onDismiss).toHaveBeenCalled()
  },
})

const iconMap = {
  GitPullRequestIcon: <GitPullRequestIcon />,
  CopilotIcon: <CopilotIcon />,
}

export const Playground = meta.story({
  render: ({onDismiss, primaryAction, secondaryAction, leadingVisual, ...rest}) => {
    // Map the string selection to the actual icon component
    const leadingVisualElement = leadingVisual && iconMap[leadingVisual as keyof typeof iconMap]

    return (
      <PageLayout>
        <PageLayout.Pane divider="line" position="start">
          <Banner
            aria-label="Pane level banner"
            onDismiss={onDismiss ? action('onDismiss') : undefined}
            primaryAction={
              primaryAction ? (
                <Banner.PrimaryAction onClick={action('Primary')}>{primaryAction}</Banner.PrimaryAction>
              ) : null
            }
            secondaryAction={
              secondaryAction ? (
                <Banner.SecondaryAction onClick={action('Secondary')}>{secondaryAction}</Banner.SecondaryAction>
              ) : null
            }
            leadingVisual={leadingVisualElement}
            {...rest}
          />
        </PageLayout.Pane>

        <PageLayout.Content>
          <Banner
            aria-label="Content level banner"
            onDismiss={onDismiss ? action('onDismiss') : undefined}
            primaryAction={
              primaryAction ? (
                <Banner.PrimaryAction onClick={action('Primary')}>{primaryAction}</Banner.PrimaryAction>
              ) : null
            }
            secondaryAction={
              secondaryAction ? (
                <Banner.SecondaryAction onClick={action('Secondary')}>{secondaryAction}</Banner.SecondaryAction>
              ) : null
            }
            leadingVisual={leadingVisualElement}
            {...rest}
          />
        </PageLayout.Content>
      </PageLayout>
    )
  },
  args: {
    title: 'Banner title',
    description: 'GitHub users are now required to enable two-factor authentication as an additional security measure.',
    variant: 'info',
  },
  argTypes: {
    title: {
      control: 'text',
    },
    hideTitle: {
      control: 'boolean',
    },
    description: {
      control: 'text',
    },
    leadingVisual: {
      control: {
        type: 'select',
      },
      options: [undefined, 'GitPullRequestIcon', 'CopilotIcon'],
    },
    onDismiss: {
      control: 'boolean',
    },
    primaryAction: {
      control: 'text',
    },
    secondaryAction: {
      control: 'text',
    },
    variant: {
      control: 'select',
      options: ['critical', 'info', 'success', 'upsell', 'warning'],
    },
  },
})
