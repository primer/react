import TabNav from '../TabNav'
import {Button} from '../../Button'
import type React from 'react'

const RouterLink: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
}> = () => null

export function shouldAcceptCallWithNoProps() {
  return (
    <>
      <TabNav />
      <TabNav.Link />
    </>
  )
}

export function shouldAcceptButtonAsProps() {
  return <TabNav.Link as={Button} />
}

export function shouldAcceptTabNavLinkprops() {
  return <TabNav.Link to="to something" selected as={Button} />
}

export function shouldAcceptDisableProps() {
  return (
    <TabNav.Link
      disabled={true}
      onClick={() => {
        // noop
      }}
    />
  )
}

export function shouldAcceptStringClassNameFromCustomAs() {
  return <TabNav.Link as={RouterLink} to="/home" className="custom" />
}

export function shouldRejectFunctionClassNameFromCustomAs() {
  // @ts-expect-error className is merged with Primer styles and must be a string
  return <TabNav.Link as={RouterLink} to="/home" className={({isActive}) => (isActive ? 'active' : '')} />
}
