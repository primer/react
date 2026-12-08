import preview from '../../.storybook/preview'
import React from 'react'
import type {ComponentProps} from '../utils/types'
import Breadcrumbs from './Breadcrumbs'

const meta = preview.type<{args: ComponentProps<typeof Breadcrumbs>}>().meta({
  title: 'Components/Breadcrumbs',
  component: Breadcrumbs,
})

export const Default = meta.story(() => (
  <Breadcrumbs>
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">About</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Team
    </Breadcrumbs.Item>
  </Breadcrumbs>
))
