import preview from '../../.storybook/preview'
import {Banner} from '../index'
import {FeatureFlags} from '../FeatureFlags'
import {action} from 'storybook/actions'

const meta = preview.meta({
  title: 'Components/Banner',
  component: Banner,
})

export const Default = meta.story({
  render: args => <Banner {...args} />,
  args: {
    title: 'Account notice',
    description: 'Review your account settings.',
    onDismiss: action('Dismiss'),
  },
})

export const Playground = meta.story({
  render: args => <Banner {...args} />,
  args: {
    title: 'Account notice',
    description: 'Review your account settings.',
    variant: 'info',
    onDismiss: action('Dismiss'),
  },
})

export const WithPartsFlag = meta.story({
  render: () => (
    <FeatureFlags flags={{primer_react_banner_parts: true}}>
      <Banner primaryAction={<Banner.PrimaryAction onClick={action('Continue')}>Continue</Banner.PrimaryAction>}>
        <Banner.Title>Account notice</Banner.Title>
        <Banner.Description>Review your account settings.</Banner.Description>
      </Banner>
    </FeatureFlags>
  ),
})
