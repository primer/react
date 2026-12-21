import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import Timeline from './Timeline'
import {GitCommitIcon} from '@primer/octicons-react'

const meta = preview.type<{args: ComponentProps<typeof Timeline>}>().meta({
  title: 'Components/Timeline/Dev',
  component: Timeline,
  subcomponents: {
    'Timeline.Item': Timeline.Item,
    'Timeline.Badge': Timeline.Badge,
    'Timeline.Body': Timeline.Body,
    'Timeline.Break': Timeline.Break,
  },
})

export const Default = meta.story(() => (
  <Timeline>
    <Timeline.Item>
      <Timeline.Badge>
        <GitCommitIcon aria-label="Commit" />
      </Timeline.Badge>
      <Timeline.Body>This is a message</Timeline.Body>
    </Timeline.Item>
  </Timeline>
))
