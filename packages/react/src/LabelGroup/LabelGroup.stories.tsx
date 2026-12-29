import preview from '../../.storybook/preview'
import type React from 'react'
import type {LabelGroupProps} from './LabelGroup'
import LabelGroup from './LabelGroup'
import Label from '../Label/Label'
import classes from './LabelGroup.stories.module.css'

const meta = preview.meta({
  title: 'Components/LabelGroup',
  component: LabelGroup,
})

const ResizableContainer = ({children, ...props}: {children: React.ReactNode}) => (
  <div className={classes.ResizableContainer} {...props}>
    {children}
  </div>
)

export const Default = meta.story(() => (
  <LabelGroup>
    <Label>One</Label>
    <Label>Two</Label>
    <Label>Three</Label>
    <Label>Four</Label>
    <Label>Five</Label>
    <Label>Six</Label>
    <Label>Seven</Label>
    <Label>Eight</Label>
    <Label>Nine</Label>
    <Label>Ten</Label>
    <Label>Eleven</Label>
    <Label>Twelve</Label>
    <Label>Thirteen</Label>
    <Label>Fourteen</Label>
    <Label>Fifteen</Label>
    <Label>Sixteen</Label>
  </LabelGroup>
))

export const Playground = meta.story({
  render: ({autoTruncateTokens, visibleChildCount, ...restArgs}: LabelGroupProps & {autoTruncateTokens?: boolean}) => {
    const visibleChildCountValue = autoTruncateTokens ? 'auto' : visibleChildCount

    return (
      <ResizableContainer>
        <LabelGroup {...restArgs} visibleChildCount={visibleChildCountValue}>
          <Label>One</Label>
          <Label>Two</Label>
          <Label>Three</Label>
          <Label>Four</Label>
          <Label>Five</Label>
          <Label>Six</Label>
          <Label>Seven</Label>
          <Label>Eight</Label>
          <Label>Nine</Label>
          <Label>Ten</Label>
          <Label>Eleven</Label>
          <Label>Twelve</Label>
          <Label>Thirteen</Label>
          <Label>Fourteen</Label>
          <Label>Fifteen</Label>
          <Label>Sixteen</Label>
        </LabelGroup>
      </ResizableContainer>
    )
  },
  args: {
    as: 'ul',
  },
  argTypes: {
    overflowStyle: {
      control: {
        type: 'radio',
      },
      options: ['inline', 'overlay'],
    },
    autoTruncateTokens: {
      name: 'Truncate to fit width',
      control: {
        type: 'boolean',
      },
    },
    visibleChildCount: {
      control: {
        type: 'number',
      },
      if: {arg: 'autoTruncateTokens', truthy: false},
    },
  },
})
