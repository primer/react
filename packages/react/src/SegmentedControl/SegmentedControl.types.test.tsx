import type {ComponentProps} from 'react'
import {LogoGithubIcon} from '@primer/octicons-react'
import {SegmentedControl} from './SegmentedControl'

type DensityToggleProps = Omit<ComponentProps<typeof SegmentedControl>, 'aria-label' | 'children' | 'aria-labelledby'>

export function wrappedWithOmitComponentProps(props: DensityToggleProps) {
  return (
    <SegmentedControl {...props} aria-label="Display density">
      <SegmentedControl.Button>Comfortable</SegmentedControl.Button>
    </SegmentedControl>
  )
}

export function buttonWithLeadingIconElement() {
  return (
    <SegmentedControl>
      <SegmentedControl.Button leadingVisual={<LogoGithubIcon />}>Button</SegmentedControl.Button>
    </SegmentedControl>
  )
}

export function iconButtonWithIconElement() {
  return (
    <SegmentedControl>
      <SegmentedControl.IconButton aria-label="A label" icon={<LogoGithubIcon />}>
        Button
      </SegmentedControl.IconButton>
    </SegmentedControl>
  )
}

export function rejectsSimultaneousAsAndRender() {
  return (
    // @ts-expect-error as and render are mutually exclusive
    <SegmentedControl aria-label="File view" as="ul" render={<ul />} />
  )
}
