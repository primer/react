import preview from '../../../.storybook/preview'
import {Banner} from '..'
import {action} from 'storybook/actions'
import Link from '../../Link'
import {AriaAlert, AriaStatus} from '../../live-region'
import FormControl from '../../FormControl'
import RadioGroup from '../../RadioGroup'
import Radio from '../../Radio'
import {Button} from '../../Button'
import React from 'react'
import {useFocus} from '../../internal/hooks/useFocus'
import {PageLayout} from '../../PageLayout'
import classes from './Banner.examples.stories.module.css'

const meta = preview.meta({
  title: 'Experimental/Components/Banner/Examples',
  component: Banner,
})

export const WithUserAction = meta.story(() => {
  const [hasError, setHasError] = React.useState(false)
  const bannerRef = React.useRef<React.ElementRef<typeof Banner>>(null)
  const focus = useFocus()

  return (
    <>
      {hasError ? (
        <Banner
          ref={bannerRef}
          title="Error"
          description={<AriaAlert>Something went wrong. Please try again later.</AriaAlert>}
          variant="critical"
        />
      ) : null}
      <Button
        type="button"
        onClick={event => {
          action('Update profile')(event)
          setHasError(true)
          focus(bannerRef)
        }}
      >
        Update profile
      </Button>
    </>
  )
})

export const WithAnnouncement = meta.story(() => {
  type Choice = 'one' | 'two' | 'three'
  const messages: Map<Choice, string> = new Map([
    ['one', 'This is a message for choice one'],
    ['two', 'This is a message for choice two'],
    ['three', 'This is a message for choice three'],
  ])
  const [selected, setSelected] = React.useState<Choice>('one')

  return (
    <>
      <Banner
        title="Info"
        description={<AriaStatus>{messages.get(selected)}</AriaStatus>}
        onDismiss={action('onDismiss')}
        primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
        secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
      />
      <RadioGroup
        name="options"
        onChange={(selected, event) => {
          action('onChange')(selected, event)
          setSelected(selected as Choice)
        }}
        className={classes.RadioGroupWithTopMargin}
      >
        <RadioGroup.Label>Choices</RadioGroup.Label>
        <FormControl>
          <Radio value="one" defaultChecked />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Radio value="two" />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Radio value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
      </RadioGroup>
    </>
  )
})

export const WithCustomHeading = meta.story(() => {
  return (
    <Banner
      onDismiss={action('onDismiss')}
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
    >
      <Banner.Title as="h3">Info</Banner.Title>
      <Banner.Description>
        GitHub users are{' '}
        <Link inline href="#" onClick={action('Link')}>
          now required
        </Link>{' '}
        to enable two-factor authentication as an additional security measure.
      </Banner.Description>
    </Banner>
  )
})

export const InSidebar = meta.story(() => {
  return (
    <>
      <PageLayout>
        <PageLayout.Header divider="line">PageLayout Header</PageLayout.Header>
        <PageLayout.Pane position="start" divider="line">
          <h2>PageLayout Pane</h2>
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
            primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
            secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
          />
        </PageLayout.Pane>
        <PageLayout.Content>
          <h1>PageLayout Content</h1>
        </PageLayout.Content>
      </PageLayout>
    </>
  )
})

export const Multiline = meta.story(() => {
  return (
    <Banner
      onDismiss={action('onDismiss')}
      title="Info"
      description="GitHub users are now required to enable two-factor authentication as an additional security measure. Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen bSed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem. Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur? Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur, vel illum qui dolorem eum fugiat quo voluptas nulla pariatur?"
      primaryAction={<Banner.PrimaryAction onClick={action('Primary')}>Button</Banner.PrimaryAction>}
      secondaryAction={<Banner.SecondaryAction onClick={action('Secondary')}>Button</Banner.SecondaryAction>}
    />
  )
})

export const DismissBanner = meta.story(() => {
  const ref = React.useRef<React.ElementRef<'h2'>>(null)
  const [banner, setBanner] = React.useState<React.ComponentPropsWithoutRef<typeof Banner> | null>({
    title: 'Info',
    description: (
      <>
        GitHub users are{' '}
        <Link inline href="#" onClick={action('Link')}>
          now required
        </Link>{' '}
        to enable two-factor authentication as an additional security measure.
      </>
    ),
  })

  return (
    <>
      <main>
        {banner ? (
          <Banner
            title={banner.title}
            description={banner.description}
            onDismiss={() => {
              action('onDismiss')()
              setBanner(null)
              ref.current?.focus()
            }}
          />
        ) : null}
        <h2 ref={ref} tabIndex={-1}>
          Example page title
        </h2>
        <p>Example page content</p>
      </main>
    </>
  )
})
