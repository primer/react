import preview from '../../.storybook/preview'
import type {ReactNode} from 'react'
import {PeopleIcon, RocketIcon} from '@primer/octicons-react'
import {Card} from './index'
import classes from './Card.stories.module.css'

type PlaygroundArgs = {
  showIcon: boolean
  showMetadata: boolean
  layout: 'default' | 'compact'
  padding: 'none' | 'condensed' | 'regular' | 'spacious' | 'normal'
  shadow: boolean
  borderRadius: 'medium' | 'large'
  children?: ReactNode
}

const meta = preview.type<{args: {children?: ReactNode}}>().meta({
  title: 'Experimental/Components/Card',
  component: Card,
  decorators: [
    Story => (
      <div className={classes.WidthConstraintContainer}>
        <Story />
      </div>
    ),
  ],
})

export const Default = meta.story(() => {
  return (
    <Card>
      <Card.Icon icon={RocketIcon} />
      <Card.Heading>Card Heading</Card.Heading>
      <Card.Description>This is a description of the card providing supplemental information.</Card.Description>
      <Card.Metadata>
        <PeopleIcon size={16} />3 contributors
      </Card.Metadata>
    </Card>
  )
})

export const Playground = meta.type<{args: PlaygroundArgs}>().story({
  render: ({showIcon, showMetadata, layout, padding, borderRadius, shadow}) => (
    <Card layout={layout} padding={padding} borderRadius={borderRadius} shadow={shadow}>
      {showIcon && <Card.Icon icon={RocketIcon} />}
      <Card.Heading>Playground Card</Card.Heading>
      <Card.Description>Experiment with the Card component and its subcomponents.</Card.Description>
      {showMetadata && <Card.Metadata>Just now</Card.Metadata>}
    </Card>
  ),
  args: {
    showIcon: true,
    showMetadata: true,
    layout: 'default',
    padding: 'normal',
    borderRadius: 'large',
    shadow: true,
    children: null,
  },
  argTypes: {
    showIcon: {
      control: {type: 'boolean'},
      description: 'Show or hide the Card.Icon subcomponent',
    },
    showMetadata: {
      control: {type: 'boolean'},
      description: 'Show or hide the Card.Metadata subcomponent',
    },
    layout: {
      control: {type: 'radio'},
      options: ['default', 'compact'],
      description: 'Controls the layout of the Card',
    },
    padding: {
      control: {type: 'radio'},
      options: ['none', 'condensed', 'regular', 'spacious', 'normal'],
      description:
        'Internal padding: none (0px), condensed (8px), regular (16px), spacious (24px), normal (24px, or 16px in compact layout)',
    },
    borderRadius: {
      control: {type: 'radio'},
      options: ['medium', 'large'],
      description: 'Controls the border radius of the Card',
    },
    shadow: {
      control: {type: 'boolean'},
      description: 'Show or hide the Card shadow',
    },
  },
})
