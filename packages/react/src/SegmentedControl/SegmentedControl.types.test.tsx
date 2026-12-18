import {forwardRef, type ComponentProps, type ComponentPropsWithoutRef, type MouseEventHandler} from 'react'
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

const CustomList = forwardRef<HTMLOListElement, ComponentPropsWithoutRef<'ol'>>((props, ref) => (
  <ol {...props} ref={ref} />
))

export function polymorphicRootWithNumericOnChange() {
  return (
    <>
      <SegmentedControl
        aria-label="Views"
        as="ol"
        onChange={index => {
          const n: number = index
          void n
        }}
      />
      <SegmentedControl
        aria-label="Views"
        as={CustomList}
        onChange={index => {
          const n: number = index
          void n
        }}
      />
    </>
  )
}

export function segmentsWithAnchorClickHandlers(onClick: MouseEventHandler<HTMLAnchorElement>) {
  return (
    <SegmentedControl aria-label="Views">
      <SegmentedControl.Button as="a" href="#preview" onClick={onClick}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.IconButton as="a" href="#raw" aria-label="Raw" icon={LogoGithubIcon} onClick={onClick} />
    </SegmentedControl>
  )
}
