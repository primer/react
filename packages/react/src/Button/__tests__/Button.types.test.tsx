import {LogoGithubIcon, StopIcon} from '@primer/octicons-react'
import React, {useRef} from 'react'
import {Button, IconButton, LinkButton} from '../../Button'
import type {LinkButtonProps} from '../../Button'

const RouterLink: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
}> = () => null

export function shouldAcceptOnlyAChildProp() {
  return <Button>child</Button>
}

export function ShouldAcceptKnownButtonPropsAndDomProps() {
  const buttonEl = useRef<HTMLButtonElement | null>(null)
  return (
    <Button
      ref={buttonEl}
      leadingVisual={() => <></>}
      trailingVisual={() => <></>}
      size="medium"
      variant="primary"
      disabled
      aria-label="Test label"
      onClick={e => {
        // current target is assignable to HTMLButtonElement
        buttonEl.current = e.currentTarget
      }}
    >
      Child
    </Button>
  )
}

export function shouldNotAcceptOutlandishProps() {
  // @ts-expect-error system props should not be accepted
  return <Button anOutlandshPropThatShouldNotBeAllowedOnA={'Button'} />
}

export function iconButtonRequiredProps() {
  return (
    <>
      <IconButton icon={StopIcon} aria-label="Stop icon" />
      <IconButton icon={StopIcon} aria-labelledby="Stop icon" />
    </>
  )
}

export function iconButtonSupportsIconElement() {
  return (
    <>
      <IconButton icon={<StopIcon />} aria-label="Stop icon" />
      <IconButton icon={<StopIcon />} aria-labelledby="stop-label" />
      <IconButton as="a" href="/" icon={<StopIcon />} aria-label="Stop icon" />
    </>
  )
}

export function iconButtonSupportsReactNode() {
  return <IconButton icon="icon" aria-label="Stop icon" />
}

export function iconButtonShouldNotHaveLabelAndLabelledBy() {
  // @ts-expect-error aria-label and aria-labelledby should not be allowed together
  return <IconButton icon={StopIcon} aria-label="Stop icon" aria-labelledby="Stop icon" />
}

export function iconButtonRequiresAnIcon() {
  // @ts-expect-error icon is required
  return <IconButton aria-label="Stop icon" />
}

export function iconButtonOptionalProps() {
  return (
    <>
      <IconButton icon={StopIcon} aria-label="Stop icon" size="small" />
      <IconButton icon={StopIcon} aria-label="Stop icon" variant="danger" />
    </>
  )
}

export function iconButtonAcceptsStringClassNameFromCustomAs() {
  return <IconButton as={RouterLink} to="/home" className="custom" icon={StopIcon} aria-label="Go home" />
}

export function iconButtonRejectsFunctionClassNameFromCustomAs() {
  const activeClassName = ({isActive}: {isActive: boolean}) => (isActive ? 'active' : '')
  // @ts-expect-error className is merged with Primer styles and must be a string
  return <IconButton as={RouterLink} to="/home" className={activeClassName} icon={StopIcon} aria-label="Go home" />
}

export function iconButtonShouldNotAcceptOutlandishProps() {
  // @ts-expect-error system props should not be accepted
  return <Button icon={StopIcon} aria-label="Stop icon" anOutlandshPropThatShouldNotBeAllowedOnA={'Button'} />
}

export function supportsNoChildren() {
  return <Button />
}

export function supportsLeadingVisual() {
  return <Button leadingVisual={() => <span />}>child</Button>
}

export function supportsTrailingVisual() {
  return <Button trailingVisual={() => <span />}>child</Button>
}

export function supportsLeadingVisualElement() {
  return <Button leadingVisual={<LogoGithubIcon />}>child</Button>
}

export function supportsTrailingVisualElement() {
  return <Button trailingVisual={<LogoGithubIcon />}>child</Button>
}

export function linkButtonAcceptsAllAnchorAttributes() {
  const props: LinkButtonProps = {
    href: '/code',
    target: '_blank',
    rel: 'noopener',
    download: 'file.txt',
    title: 'Code',
    className: 'link',
    variant: 'primary',
  }
  return <LinkButton {...props}>Code</LinkButton>
}

export function linkButtonKeepsExistingEventTypes() {
  return (
    <LinkButton
      href="/code"
      target="_blank"
      rel="noopener"
      download="file.txt"
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
      }}
    >
      Code
    </LinkButton>
  )
}

export function linkButtonAcceptsButtonEventTypesWithAs() {
  return (
    <LinkButton
      as="button"
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
      }}
    >
      Code
    </LinkButton>
  )
}

const CustomLink = React.forwardRef<
  HTMLAnchorElement,
  {to: string; state?: {from: string}; children?: React.ReactNode}
>(({to, children}, ref) => (
  <a href={to} ref={ref}>
    {children}
  </a>
))

export function linkButtonKeepsCustomAsPropTypes() {
  return (
    <LinkButton as={CustomLink} to="/code" state={{from: 'home'}}>
      Code
    </LinkButton>
  )
}

export function linkButtonRequiresCustomAsProps() {
  // @ts-expect-error the custom component requires to
  return <LinkButton as={CustomLink}>Code</LinkButton>
}

export function linkButtonTypesRefsFromAs() {
  return (
    <>
      <LinkButton ref={React.createRef<HTMLAnchorElement>()}>Code</LinkButton>
      <LinkButton as="button" ref={React.createRef<HTMLButtonElement>()}>
        Code
      </LinkButton>
      {/* @ts-expect-error the default element is an anchor */}
      <LinkButton ref={React.createRef<HTMLButtonElement>()}>Code</LinkButton>
    </>
  )
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false
