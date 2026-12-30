import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import Label from './Label'
import {TriangleDownIcon} from '@primer/octicons-react'

const meta = preview.type<{args: ComponentProps<typeof Label>}>().meta({
  title: 'Components/Label/Features',
  component: Label,
})

export const Primary = meta.story(() => <Label variant="primary">Primary</Label>)

export const Secondary = meta.story(() => <Label variant="secondary">Secondary</Label>)

export const Accent = meta.story(() => <Label variant="accent">Accent</Label>)

export const Success = meta.story(() => <Label variant="success">Success</Label>)

export const Attention = meta.story(() => <Label variant="attention">Attention</Label>)

export const Severe = meta.story(() => <Label variant="severe">Primary</Label>)

export const Danger = meta.story(() => <Label variant="danger">Danger</Label>)

export const Done = meta.story(() => <Label variant="done">Done</Label>)

export const Sponsors = meta.story(() => <Label variant="sponsors">Sponsors</Label>)

export const SizeLarge = meta.story(() => <Label size="large">Default</Label>)

export const SizeSmall = meta.story(() => <Label size="small">Default</Label>)

export const AsButton = meta.story(() => (
  <Label as="button" onClick={() => alert('Clicked!')}>
    Clickable
  </Label>
))

export const TrailingAction = meta.story(() => (
  <Label as="button" trailingAction={TriangleDownIcon} onClick={() => alert('Clicked!')}>
    Clickable
  </Label>
))
