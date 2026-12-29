import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import ToggleSwitch from './ToggleSwitch'
import Text from '../Text'
import ToggleSwitchStoryWrapper from './ToggleSwitchStoryWrapper'
import classes from './ToggleSwitch.stories.module.css'

const meta = preview.type<{args: ComponentProps<typeof ToggleSwitch>}>().meta({
  title: 'Components/ToggleSwitch',
  component: ToggleSwitch,
  decorators: [
    Story => {
      return <ToggleSwitchStoryWrapper>{Story()}</ToggleSwitchStoryWrapper>
    },
  ],
  args: {
    'aria-labelledby': 'toggle',
  },
  argTypes: {
    'aria-labelledby': {
      control: false,
    },
  },
})

export const Playground = meta.story({
  render: args => (
    <>
      <Text id="toggle" className={classes.TextLargeBold}>
        Toggle label
      </Text>
      <ToggleSwitch {...args} aria-labelledby="toggle" />
    </>
  ),
  args: {
    checked: undefined,
    disabled: false,
    loading: false,
    size: 'medium',
  },
  argTypes: {
    checked: {
      control: {
        type: 'boolean',
      },
    },
    disabled: {
      control: {
        type: 'boolean',
      },
    },
    loading: {
      control: {
        type: 'boolean',
      },
    },
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium'],
    },
    buttonLabelOn: {
      control: {
        type: 'text',
      },
    },
    buttonLabelOff: {
      control: {
        type: 'text',
      },
    },
  },
})

export const Default = meta.story(() => (
  <>
    <Text id="toggle" className={classes.TextMediumBold}>
      Toggle label
    </Text>
    <ToggleSwitch aria-labelledby="toggle" />
  </>
))
