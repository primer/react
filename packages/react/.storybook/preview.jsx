import {definePreview} from '@storybook/react-vite'
import React, {useEffect, Profiler} from 'react'
import {ThemeProvider} from '../src/ThemeProvider'
import BaseStyles from '../src/BaseStyles'
import {FeatureFlags} from '../src/FeatureFlags'
import {DefaultFeatureFlags} from '../src/FeatureFlags/DefaultFeatureFlags'
import {clsx} from 'clsx'

import './storybook.css'
import './primitives-v8.css'
import addonA11y from '@storybook/addon-a11y'
import addonLinks from '@storybook/addon-links'
import addonDocs from '@storybook/addon-docs'
import * as githubUiStorybookAddonPerformancePanel from '@github-ui/storybook-addon-performance-panel/preview'

// TODO: Update the hard-coded values when the primitives are ready
const breakpoints = ['544px', '768px', '1012px', '1280px']
export const PrimerBreakpoints = {
  xsmall: {width: '320px'},
  small: {width: breakpoints[0]},
  medium: {width: breakpoints[1]},
  large: {width: breakpoints[2]},
  xlarge: {width: breakpoints[3]},
  xxlarge: {width: '1400px'},
}

const storybookViewports = {}
for (const [viewport, {width}] of Object.entries(PrimerBreakpoints)) {
  storybookViewports[viewport] = {
    name: viewport,
    styles: {
      width,
      height: '100%',
    },
  }
}

const primerThemes = [
  {value: 'light', left: '☀️', title: 'Light'},
  {value: 'light_colorblind', left: '☀️', title: 'Light Protanopia & Deuteranopia'},
  {value: 'light_tritanopia', left: '☀️', title: 'Light Tritanopia'},
  {value: 'light_high_contrast', left: '☀️', title: 'Light High Contrast'},
  {value: 'dark', left: '🌗', title: 'Dark'},
  {value: 'dark_dimmed', left: '🌗', title: 'Dark Dimmed'},
  {value: 'dark_colorblind', left: '🌗', title: 'Dark Protanopia & Deuteranopia'},
  {value: 'dark_tritanopia', left: '🌗', title: 'Dark Tritanopia'},
  {value: 'dark_high_contrast', left: '🌗', title: 'Dark High Contrast'},
]

const defaultFeatureFlags = new Map(DefaultFeatureFlags.flags)
const featureFlagEnvList = new Set([])

for (const flag of featureFlagEnvList) {
  if (import.meta.env[`VITE_${flag}`] === '1') {
    defaultFeatureFlags.set(flag.toLocaleLowerCase(), true)
  }
}

export default definePreview({
  globalTypes: {
    colorScheme: {
      name: 'Theme',
      description: 'Switch themes',
      toolbar: {
        icon: 'contrast',
        items: [...primerThemes, {value: 'all', left: '', title: 'All'}],
        showName: true,
        dynamicTitle: true,
      },
    },
    appearance: {
      name: 'Appearance',
      description: 'Switch component appearance',
      toolbar: {
        icon: 'paintbrush',
        items: [
          {value: 'legacy', title: 'Legacy'},
          {value: 'modern', title: 'Modern'},
        ],
        showName: true,
        dynamicTitle: true,
      },
    },
    featureFlags: {
      name: 'Feature flags',
      description: 'Toggle feature flags',
    },
    showSurroundingElements: {},
  },
  initialGlobals: {
    colorScheme: 'light',
    appearance: 'legacy',
    featureFlags: Object.fromEntries(defaultFeatureFlags),
  },
  decorators: [
    (Story, context) => {
      const {colorScheme} = context.globals
      // Keep the default stories and visual tests on ThemeProvider's implicit legacy appearance.
      const appearance = context.globals.appearance === 'legacy' ? undefined : context.globals.appearance
      useEffect(() => {
        const colorMode = colorScheme.startsWith('light') ? 'light' : 'dark'
        document.body.setAttribute('data-color-mode', colorMode)

        const lightTheme = colorScheme.startsWith('light') ? colorScheme : undefined
        document.body.setAttribute('data-light-theme', lightTheme)

        const darkTheme = colorScheme.startsWith('dark') ? colorScheme : undefined
        document.body.setAttribute('data-dark-theme', darkTheme)
      }, [colorScheme])

      // Set data-a11y-link-underlines=true to enable underlines in all stories except the Link dev Inline Story.
      const wrapperProps =
        context.id !== 'components-link-dev--inline' ||
        context.id !== 'components-button-dev--link-variant-with-underline-preference'
          ? {
              'data-a11y-link-underlines': true,
              className: 'story-wrap',
            }
          : {className: 'story-wrap'}
      const showSurroundingElements =
        context.globals.showSurroundingElements ?? window.localStorage.getItem('showSurroundingElements') === 'true'
      return context.globals.colorScheme === 'all' ? (
        primerThemes.map(({value: theme}) => (
          <ThemeProvider key={theme} appearance={appearance} dayScheme={theme} nightScheme={theme} colorMode="day">
            <div
              id="story"
              className={clsx(context.globals.colorScheme === 'all' && 'story-wrap-grid', 'story-wrap')}
              data-color-mode={theme.startsWith('dark') ? 'dark' : 'light'}
              data-light-theme={theme.startsWith('light') ? theme : undefined}
              data-dark-theme={theme.startsWith('dark') ? theme : undefined}
            >
              <BaseStyles>
                <Story {...context} />
                {context.globals.colorScheme === 'all' && <p className="theme-name">{theme}</p>}
              </BaseStyles>
            </div>
          </ThemeProvider>
        ))
      ) : (
        <Profiler id="storybook-preview">
          <ThemeProvider
            appearance={appearance}
            dayScheme={context.globals.colorScheme}
            nightScheme={context.globals.colorScheme}
            colorMode="day"
          >
            <div {...wrapperProps}>
              <BaseStyles>
                {showSurroundingElements ? <a href="https://github.com/primer/react">Primer documentation</a> : ''}
                <FeatureFlags>
                  <Story {...context} />
                </FeatureFlags>
                {showSurroundingElements ? <a href="https://github.com/primer/react">Primer documentation</a> : ''}
              </BaseStyles>
            </div>
          </ThemeProvider>
        </Profiler>
      )
    },
    (Story, context) => {
      const {featureFlags} = context.globals
      return (
        <FeatureFlags flags={featureFlags}>
          <Story {...context} />
        </FeatureFlags>
      )
    },
  ],
  parameters: {
    html: {
      root: '#html-addon-root',
      removeEmptyComments: true,
    },

    controls: {
      hideNoControlsWarning: true,
    },

    viewport: {
      options: {
        ...storybookViewports,
      },
    },

    docs: {
      codePanel: true,
    },
  },
  addons: [addonA11y(), addonLinks(), addonDocs(), githubUiStorybookAddonPerformancePanel],
})
