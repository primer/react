import {LogoGithubIcon} from '@primer/octicons-react'
import {SegmentedControl} from './SegmentedControl'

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
