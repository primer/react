import preview from '../../.storybook/preview'
import CounterLabel from './CounterLabel'

const meta = preview.meta({
  title: 'Components/CounterLabel/Features',
  component: CounterLabel,
})

export const PrimaryTheme = meta.story(() => <CounterLabel variant="primary">12</CounterLabel>)

export const SecondaryTheme = meta.story(() => <CounterLabel variant="secondary">12</CounterLabel>)
