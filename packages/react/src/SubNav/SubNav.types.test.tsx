import type React from 'react'
import {createRef} from 'react'
import SubNav, {type SubNavLinkProps} from '../SubNav'

export function shouldAcceptCallWithNoProps() {
  return (
    <>
      <SubNav />
      <SubNav.Link />
      <SubNav.Links />
    </>
  )
}

export function shouldNotAcceptSystemProps() {
  return (
    <>
      {/* @ts-expect-error system props should not be accepted */}
      <SubNav backgroundColor="thistle" />
      {/* @ts-expect-error system props should not be accepted */}
      <SubNav.Link backgroundColor="thistle" />
      {/* @ts-expect-error system props should not be accepted */}
      <SubNav.Links backgroundColor="thistle" />
    </>
  )
}

export function shouldInferAnchorByDefault() {
  return (
    <SubNav.Link
      href="#"
      ref={createRef<HTMLAnchorElement>()}
      onClick={(event: React.MouseEvent<HTMLAnchorElement>) => event.currentTarget.href}
    />
  )
}

export function shouldUseTheAsElementRefAndEvents() {
  return (
    <SubNav.Link
      as="button"
      ref={createRef<HTMLButtonElement>()}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => event.currentTarget.disabled}
    />
  )
}

export function shouldAcceptSpreadSubNavLinkProps(props: SubNavLinkProps) {
  return <SubNav.Link {...props} />
}

export function shouldRejectAnAnchorRefWhenRenderedAsAButton() {
  // @ts-expect-error the ref receives a button, not an anchor
  return <SubNav.Link as="button" ref={createRef<HTMLAnchorElement>()} />
}

export function shouldUseTheAsComponentToProp() {
  const RouterLink = ({to, children, ...props}: React.ComponentPropsWithoutRef<'a'> & {to: string}) => (
    <a href={to} {...props}>
      {children}
    </a>
  )
  return (
    <>
      <SubNav.Link to="/home" />
      <SubNav.Link as={RouterLink} to="/home" />
      {/* @ts-expect-error RouterLink requires `to` */}
      <SubNav.Link as={RouterLink} />
      {/* @ts-expect-error RouterLink's `to` is a string */}
      <SubNav.Link as={RouterLink} to={{pathname: '/home'}} />
    </>
  )
}

export function shouldCheckRefsWhenSpreadingAs() {
  // @ts-expect-error the ref receives a button, not an anchor
  return <SubNav.Link {...{as: 'button' as const, ref: createRef<HTMLAnchorElement>()}} />
}

export function shouldRejectFunctionClassNameFromCustomAs() {
  const RouterLink = (props: {to: string; className?: string | ((state: {isActive: boolean}) => string)}) => (
    <a href={props.to}>Link</a>
  )
  // @ts-expect-error className is merged with Primer styles and must be a string
  return <SubNav.Link as={RouterLink} to="/home" className={({isActive}) => (isActive ? 'active' : '')} />
}
