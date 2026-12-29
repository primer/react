import preview from '../../.storybook/preview'
import React from 'react'
import {Button} from '.'
import {DownloadIcon} from '@primer/octicons-react'
import {Banner} from '../Banner'
import {AriaStatus, AriaAlert} from '../live-region'
import {ThemeProvider} from '../next'
import {Default} from './Button.stories'
import {
  Primary,
  Danger,
  Invisible,
  Link,
  LeadingVisual,
  TrailingVisual,
  NotificationIndicator,
  TrailingCounter,
  TrailingCounterWithNoText,
  TrailingCounterWithHumanFormat,
  TrailingCounterAllVariants,
  TrailingAction,
  Block,
  Disabled,
  Inactive,
  Small,
  Medium,
  Large,
  Loading,
  LoadingCustomAnnouncement,
  LoadingWithLeadingVisual,
  LoadingWithTrailingVisual,
  LoadingWithTrailingAction,
  LoadingTrigger,
  LabelWrap,
  InactiveButtonWithTooltip,
  ExpandedButton,
  KeybindingHintBasic,
  KeybindingHintAllVariants,
  KeybindingHintAllSizes,
  KeybindingHintWithLeadingVisual,
  KeybindingHintSequence,
  KeybindingHintWithLoading,
} from './Button.features.stories'
import {
  DisabledButtonVariants,
  InvisibleVariants,
  LoadingAnnouncement,
  LinkVariantWithUnderlinePreference,
} from './Button.dev.stories'

const meta = preview.meta({
  title: 'Components/Button/Examples',
})

export const LeadingVisualSizes = meta.story(() => (
  <div style={{display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center'}}>
    {(['small', 'medium', 'large'] as const).map(size => (
      <Button key={size} size={size} leadingVisual={DownloadIcon}>
        Download
      </Button>
    ))}
    <Button block alignContent="start" leadingVisual={DownloadIcon}>
      Download all files
    </Button>
  </div>
))

export const LoadingStatusAnnouncementSuccessful = meta.story({
  render: () => {
    const [loading, setLoading] = React.useState(false)
    const [success, setSuccess] = React.useState(false)

    const resolveAction = async () => {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1500))
      setLoading(false)

      return await true
    }

    const onClick = (resolveType: 'error' | 'success') => async () => {
      const actionResult = await resolveAction()

      if (resolveType === 'error') {
        setSuccess(!actionResult)
        return
      }

      setSuccess(actionResult)
    }

    return (
      <>
        <AriaStatus>{!loading && success ? 'Export completed' : null}</AriaStatus>
        <Button loading={loading} leadingVisual={DownloadIcon} onClick={onClick('success')}>
          Export (success)
        </Button>
      </>
    )
  },
  parameters: {
    docs: {
      description: {
        story:
          'While `loading` is set, the button announces its loading state for you through its built-in live region, so you should not add a separate loading announcement. Announcing the *result* of the action is still your responsibility — here, a polite `AriaStatus` live region announces "Export completed" once the action resolves successfully.',
      },
    },
  },
})

export const LoadingStatusAnnouncementError = meta.story({
  render: () => {
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState(false)

    const resolveAction = async () => {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1500))
      setLoading(false)

      return await true
    }

    const onClick = (resolveType: 'error' | 'success') => async () => {
      const actionResult = await resolveAction()

      if (resolveType === 'error') {
        setError(actionResult)
        return
      }

      setError(!actionResult)
    }

    return (
      <>
        {!loading && error ? (
          <AriaAlert>
            <Banner title="Export failed" variant="critical" />
          </AriaAlert>
        ) : null}

        <Button loading={loading} leadingVisual={DownloadIcon} onClick={onClick('error')}>
          Export (error)
        </Button>
      </>
    )
  },
  parameters: {
    docs: {
      description: {
        story:
          'The button handles the loading announcement for you, so you only need to announce the outcome. Here, an assertive `AriaAlert` surfaces an error `Banner` when the action fails.',
      },
    },
  },
})

const examples = {
  LeadingVisualSizes,
  Default,
  ExpandedButton,
  Primary,
  Danger,
  Invisible,
  Link,
  LeadingVisual,
  TrailingVisual,
  NotificationIndicator,
  TrailingCounter,
  TrailingCounterWithNoText,
  TrailingCounterWithHumanFormat,
  TrailingCounterAllVariants,
  TrailingAction,
  Block,
  Disabled,
  Inactive,
  Small,
  Medium,
  Large,
  Loading,
  LoadingCustomAnnouncement,
  LoadingWithLeadingVisual,
  LoadingWithTrailingVisual,
  LoadingWithTrailingAction,
  LoadingTrigger,
  LabelWrap,
  InactiveButtonWithTooltip,
  KeybindingHintBasic,
  KeybindingHintAllVariants,
  KeybindingHintAllSizes,
  KeybindingHintWithLeadingVisual,
  KeybindingHintSequence,
  KeybindingHintWithLoading,
  DisabledButtonVariants,
  InvisibleVariants,
  LoadingAnnouncement,
  LinkVariantWithUnderlinePreference,
  LoadingStatusAnnouncementSuccessful,
  LoadingStatusAnnouncementError,
}

export const Gallery = meta.story(() => (
  <div style={{maxWidth: 1100, padding: 24, background: 'var(--bgColor-default)'}}>
    {Object.entries(examples).map(([name, story]) => {
      const Example = story.input.render
      return (
        <section key={name}>
          <h2 style={{fontSize: 18}}>{name.replace(/([a-z])([A-Z])/g, '$1 $2')}</h2>
          <div
            style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))', gap: 16}}
          >
            {(['legacy', 'modern'] as const).map(appearance => (
              <div
                key={appearance}
                style={{padding: 12, overflow: 'auto', border: '1px solid var(--borderColor-default)', borderRadius: 8}}
              >
                <strong>{`appearance="${appearance}"`}</strong>
                <ThemeProvider appearance={appearance}>
                  <div style={{marginTop: 12}}>
                    <Example />
                  </div>
                </ThemeProvider>
              </div>
            ))}
          </div>
        </section>
      )
    })}
  </div>
))
