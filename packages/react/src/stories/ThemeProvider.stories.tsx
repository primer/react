import preview from '../../.storybook/preview'

import ThemeProvider, {type ThemeProviderProps} from '../ThemeProvider'
import {useTheme} from '../useTheme'
import BaseStyles from '../BaseStyles'
import classes from './ThemeProvider.stories.module.css'

type ThemeProviderStoryArgs = ThemeProviderProps & {theme?: Record<string, unknown>}

const meta = preview.type<{args: ThemeProviderStoryArgs}>().meta({
  title: 'Behaviors/ThemeProvider',
  component: ThemeProvider,
  parameters: {disableThemeDecorator: true},
  argTypes: {
    theme: {
      table: {
        disable: true,
      },
    },
  },
})

function ActiveColorScheme() {
  const {colorScheme} = useTheme()
  return <span>Active color scheme: {colorScheme}</span>
}

export const Default = meta.type<{args: ThemeProviderProps}>().story({
  render: args => {
    return (
      <ThemeProvider {...args}>
        <BaseStyles>
          <ActiveColorScheme />
        </BaseStyles>
      </ThemeProvider>
    )
  },
  args: {
    colorMode: 'day',
    dayScheme: 'light',
    nightScheme: 'dark',
  },
})

function NightMode() {
  return (
    <ThemeProvider colorMode="night">
      <div className={classes.ThemedContainer}>
        Always night mode (<ActiveColorScheme />)
      </div>
    </ThemeProvider>
  )
}

function InverseMode() {
  const {resolvedColorMode} = useTheme()
  return (
    <ThemeProvider colorMode={resolvedColorMode === 'day' ? 'night' : 'day'}>
      <div className={classes.ThemedContainer}>
        Always inverse of parent mode (<ActiveColorScheme />)
      </div>
    </ThemeProvider>
  )
}

export const Nested = meta.type<{args: ThemeProviderProps}>().story({
  render: args => {
    return (
      <ThemeProvider {...args}>
        <BaseStyles>
          <ActiveColorScheme />
          <NightMode />
          <InverseMode />
        </BaseStyles>
      </ThemeProvider>
    )
  },
})

const AutoContents = () => {
  const {colorMode, resolvedColorMode} = useTheme()

  return (
    <div className={classes.AutoContainer}>
      colorMode: {colorMode} <br />
      resolvedColorMode: {resolvedColorMode} <br />
    </div>
  )
}

export const Auto = meta.story(() => {
  return (
    <ThemeProvider colorMode="auto">
      <BaseStyles>
        <AutoContents />
      </BaseStyles>
    </ThemeProvider>
  )
})
