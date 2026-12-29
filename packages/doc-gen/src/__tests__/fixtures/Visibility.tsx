import type React from 'react'

/** @internal */
interface InternalProps {
  inheritedInternal?: boolean
}

/** @private */
type PrivateProps = {
  inheritedPrivate?: boolean
}

/** @internal */
type Plumbing = {payload: {publicLabel?: string}}

interface VisibilityProps extends React.HTMLAttributes<HTMLElement>, Pick<InternalProps, 'inheritedInternal'> {
  label: string
  /** @internal */
  internalState?: boolean
  /** @private */
  privateState?: boolean
  /** @deprecated */
  legacy?: string
}

function Root(props: VisibilityProps & PrivateProps & Plumbing['payload']) {
  return <div>{props.label}</div>
}

function Part(props: {
  visible?: string
  /** @internal */
  hidden?: boolean
}) {
  return <span>{props.visible}</span>
}

export const Visibility = Object.assign(Root, {Part})
