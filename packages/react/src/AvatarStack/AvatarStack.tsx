import {clsx} from 'clsx'
import React, {useEffect, useRef, useState} from 'react'
import type {AvatarProps} from '../Avatar/Avatar'
import {AvatarStackShapeContext} from './AvatarStackContext'
import {DEFAULT_AVATAR_SIZE} from '../Avatar/Avatar'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {isResponsiveValue} from '../hooks/useResponsiveValue'
import type {WidthOnlyViewportRangeKeys} from '../utils/types/ViewportRangeKeys'
import classes from './AvatarStack.module.css'
import {hasInteractiveNodes} from '../internal/utils/hasInteractiveNodes'

const getChildSize = (child: React.ReactNode): AvatarProps['size'] => {
  if (!React.isValidElement<AvatarProps>(child)) return undefined
  return child.props.size ?? getChildSize(child.props.children) ?? DEFAULT_AVATAR_SIZE
}

const transformChildren = (children: React.ReactNode) => {
  return React.Children.map(children, child => {
    if (!React.isValidElement(child)) return child
    return React.cloneElement(child, {
      className: clsx(child.props.className, 'pc-AvatarItem', classes.AvatarItem),
    })
  })
}

export type AvatarStackProps = {
  /**
   * Align the avatars to the right
   * @default false
   */
  alignRight?: boolean
  /**
   * Do not spread the avatars on hover
   * @default false
   */
  disableExpand?: boolean
  /**
   * The style of overlapping avatars. `'cascade'` increases the overlap for 3rd+ avatars, while `'stack'` uses a
   * uniform overlap.
   * @default 'cascade'
   */
  variant?: 'cascade' | 'stack'
  /**
   * The shape of the avatars.
   * @default 'circle'
   */
  shape?: 'circle' | 'square'
  /**
   * The size of the avatar children in pixels. When omitted, the smallest `size` of the `Avatar` children is used.
   */
  size?: number | ResponsiveValue<number>
  /** Class name for custom styling. */
  className?: string
  /** A set of Avatar components to stack */
  children: React.ReactNode
  /** Inline styles for the AvatarStack container. */
  style?: React.CSSProperties
}

const AvatarStackBody = ({
  disableExpand,
  hasInteractiveChildren,
  stackContainer,
  children,
}: {
  disableExpand: boolean | undefined
  hasInteractiveChildren: boolean | undefined
  stackContainer: React.RefObject<HTMLDivElement>
} & React.ComponentPropsWithoutRef<'div'>) => {
  return (
    <div
      data-component="AvatarStack.Body"
      data-disable-expand={disableExpand ? '' : undefined}
      className={clsx(
        {
          'pc-AvatarStack--disableExpand': disableExpand,
        },
        'pc-AvatarStackBody',
        classes.AvatarStackBody,
      )}
      tabIndex={!hasInteractiveChildren && !disableExpand ? 0 : undefined}
      ref={stackContainer}
    >
      {children}
    </div>
  )
}

const AvatarStack = ({
  children,
  variant = 'cascade',
  shape = 'circle',
  alignRight,
  disableExpand,
  size,
  className,
  style,
}: AvatarStackProps) => {
  const [hasInteractiveChildren, setHasInteractiveChildren] = useState<boolean | undefined>(false)
  const stackContainer = useRef<HTMLDivElement>(null)

  const count = React.Children.toArray(children).length

  const getAvatarChildSizes = () => {
    const avatarSizeMap: Record<WidthOnlyViewportRangeKeys, number[]> = {
      narrow: [],
      regular: [],
      wide: [],
    }

    return React.Children.toArray(children).reduce<Record<WidthOnlyViewportRangeKeys, number>>(
      (acc, child) => {
        const childSize = getChildSize(child)
        if (childSize === undefined) return acc

        for (const responsiveKey of Object.keys(avatarSizeMap)) {
          // if the child has responsive `size` prop values, push the value to the appropriate viewport property in the avatarSizeMap
          if (isResponsiveValue(childSize)) {
            avatarSizeMap[responsiveKey as WidthOnlyViewportRangeKeys].push(
              childSize[responsiveKey as WidthOnlyViewportRangeKeys] || DEFAULT_AVATAR_SIZE,
            )
          }
          // Otherwise, use the same size for all viewport ranges.
          else {
            avatarSizeMap[responsiveKey as WidthOnlyViewportRangeKeys].push(childSize)
          }

          // set the smallest size in each viewport property as the value for that viewport property in the accumulator
          acc[responsiveKey as WidthOnlyViewportRangeKeys] = Math.min(
            ...avatarSizeMap[responsiveKey as WidthOnlyViewportRangeKeys],
          )
        }

        return acc
      },
      {
        narrow: DEFAULT_AVATAR_SIZE,
        regular: DEFAULT_AVATAR_SIZE,
        wide: DEFAULT_AVATAR_SIZE,
      },
    )
  }
  const childSizes = getAvatarChildSizes()

  useEffect(() => {
    if (stackContainer.current) {
      const interactiveChildren = () => {
        setHasInteractiveChildren(hasInteractiveNodes(stackContainer.current))
      }

      const observer = new MutationObserver(interactiveChildren)

      observer.observe(stackContainer.current, {childList: true})

      // Call on initial render, then call it again only if there's a mutation
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-initialize-state
      interactiveChildren()

      return () => {
        observer.disconnect()
      }
    }
  }, [])

  const getResponsiveAvatarSizeStyles = () => {
    // if there is no size set on the AvatarStack, use the `size` props of the Avatar children to set the `--avatar-stack-size` CSS variable
    if (!size) {
      return {
        '--stackSize-narrow': `${childSizes.narrow}px`,
        '--stackSize-regular': `${childSizes.regular}px`,
        '--stackSize-wide': `${childSizes.wide}px`,
      }
    }

    // if the `size` prop is set and responsive, set the `--avatar-stack-size` CSS variable for each viewport
    if (isResponsiveValue(size)) {
      return {
        '--stackSize-narrow': `${size.narrow || DEFAULT_AVATAR_SIZE}px`,
        '--stackSize-regular': `${size.regular || DEFAULT_AVATAR_SIZE}px`,
        '--stackSize-wide': `${size.wide || DEFAULT_AVATAR_SIZE}px`,
      }
    }

    // if the `size` prop is set and not responsive, it is a number, so we can just set the `--avatar-stack-size` CSS variable to that number
    return {'--avatar-stack-size': `${size}px`} as React.CSSProperties
  }

  return (
    <span
      data-component="AvatarStack"
      data-variant={variant}
      data-shape={shape}
      data-avatar-count={count > 3 ? '3+' : count}
      data-align-right={alignRight ? '' : undefined}
      data-responsive={!size || isResponsiveValue(size) ? '' : undefined}
      className={clsx(
        {
          'pc-AvatarStack--variant': variant,
          'pc-AvatarStack--shape': shape,
          'pc-AvatarStack--two': count === 2,
          'pc-AvatarStack--three': count === 3,
          'pc-AvatarStack--three-plus': count > 3,
          'pc-AvatarStack--right': alignRight,
        },
        className,
        classes.AvatarStack,
      )}
      style={{...getResponsiveAvatarSizeStyles(), ...style}}
    >
      <AvatarStackBody
        disableExpand={disableExpand}
        hasInteractiveChildren={hasInteractiveChildren}
        stackContainer={stackContainer}
      >
        <AvatarStackShapeContext.Provider value={shape}>{transformChildren(children)}</AvatarStackShapeContext.Provider>
      </AvatarStackBody>
    </span>
  )
}

export default AvatarStack
