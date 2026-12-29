import preview from '../../.storybook/preview'
import React from 'react'
import {ProgressBar} from '.'
import type {ProgressBarProps} from '.'

const sectionColorsDefault = [
  'success.emphasis',
  'accent.emphasis',
  'done.emphasis',
  'severe.emphasis',
  'danger.emphasis',
  'attention.emphasis',
]

const meta = preview.meta({
  title: 'Components/ProgressBar',
  component: ProgressBar,
})

export const Default = meta.story(() => <ProgressBar aria-label="Upload test.png" />)

export const Playground = meta.type<{args: ProgressBarProps & {sections: number}}>().story({
  render: ({sections, ...args}: ProgressBarProps & {sections: number}) => {
    let sectionColors = sectionColorsDefault
    if (args.bg && args.bg !== '') {
      sectionColors = [args.bg, ...sectionColorsDefault]
    }

    if (sections === 1) {
      return <ProgressBar {...args} style={{...(args.inline ? {width: '100px'} : {})}} aria-label="Upload test.png" />
    } else {
      return (
        <ProgressBar aria-label="Upload test.png">
          {[...Array(sections).keys()].map(i => (
            <ProgressBar.Item key={i} progress={100 / sections} bg={sectionColors[i]} />
          ))}
        </ProgressBar>
      )
    }
  },
  args: {
    progress: 66,
    barSize: 'default',
    inline: false,
    bg: 'success.emphasis',
    sections: 1,
  },
  argTypes: {
    progress: {
      control: {
        type: 'number',
      },
    },
    barSize: {
      control: {
        type: 'radio',
      },
      options: ['small', 'default', 'large'],
    },
    inline: {
      control: {
        type: 'boolean',
      },
    },
    sections: {
      control: {
        type: 'number',
        min: 1,
        max: 5,
        step: 1,
      },
    },
  },
})
