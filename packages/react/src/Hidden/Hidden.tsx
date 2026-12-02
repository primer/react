import type React from 'react'
import {type CSSProperties} from 'react'
import {clsx} from 'clsx'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import classes from './Hidden.module.css'

type Viewport = 'narrow' | 'regular' | 'wide'

export type HiddenProps = {
  /** In which viewport(s) the children are going to be hidden */
  when: Array<Viewport> | Viewport
  /** The content to hide in the given viewport(s) */
  children: React.ReactNode
  /** Class name(s) for custom styling */
  className?: string
  /** Inline styles applied to the wrapping element */
  style?: CSSProperties
}

/* Normalize the value that is received from the prop `when`.
 * For array types : ['narrow', 'wide'] -> {narrow: true, wide: true}
 * For string types: 'narrow' -> {narrow: true}
 */
function normalize(hiddenViewports: Array<Viewport> | Viewport): ResponsiveValue<boolean> {
  // For array types
  if (Array.isArray(hiddenViewports)) {
    const breakpoints: ResponsiveValue<boolean> = {}
    // ['narrow', 'wide'] -> {narrow: true, wide: true}
    for (const breakpoint of hiddenViewports) {
      breakpoints[breakpoint] = true
    }
    return breakpoints
  }
  // For string types
  // 'narrow' -> {narrow: true}
  return {
    [hiddenViewports]: true,
  }
}

export const Hidden = ({when, className, style, children}: HiddenProps) => {
  const normalizedStyles = normalize(when)

  return (
    <div
      className={clsx(className, classes.Hidden)}
      style={
        {
          '--hiddenDisplay-narrow': normalizedStyles.narrow ? 'none' : undefined,
          '--hiddenDisplay-regular': normalizedStyles.regular ? 'none' : undefined,
          '--hiddenDisplay-wide': normalizedStyles.wide ? 'none' : undefined,
          ...style,
        } as CSSProperties
      }
      data-component="Hidden"
    >
      {children}
    </div>
  )
}

Hidden.displayName = 'Hidden'
