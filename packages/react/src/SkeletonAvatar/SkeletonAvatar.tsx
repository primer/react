import type React from 'react'
import {forwardRef} from 'react'
import {isResponsiveValue} from '../hooks/useResponsiveValue'
import type {AvatarProps} from '../Avatar'
import {DEFAULT_AVATAR_SIZE} from '../Avatar/Avatar'
import classes from './SkeletonAvatar.module.css'
import skeletonClasses from '../Skeleton/skeleton.module.css'
import {clsx} from 'clsx'

interface SkeletonAvatarProps extends Omit<React.HTMLProps<HTMLElement>, 'size'> {
  /** Class name for custom styling. */
  className?: string
  /**
   * Sets the width and height of the skeleton avatar in pixels.
   *
   * @default 20
   */
  size?: AvatarProps['size']
  /**
   * Sets the shape of the skeleton avatar to a square if true. If false, the skeleton avatar will be circular.
   *
   * @default false
   */
  square?: AvatarProps['square']
}

const SkeletonAvatar = forwardRef<HTMLElement, SkeletonAvatarProps>(function SkeletonAvatar(
  {size = DEFAULT_AVATAR_SIZE, square, className, style, height, width, ...rest},
  ref,
) {
  const responsive = isResponsiveValue(size)
  const cssSizeVars = {} as Record<string, string>

  if (responsive) {
    for (const [key, value] of Object.entries(size)) {
      cssSizeVars[`--avatarSize-${key}`] = `${value}px`
    }
  } else {
    cssSizeVars['--avatarSize-regular'] = `${size}px`
  }

  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      className={clsx(className, classes.SkeletonAvatar, skeletonClasses.skeleton)}
      {...rest}
      data-component="SkeletonAvatar"
      data-responsive={responsive ? '' : undefined}
      data-square={square ? '' : undefined}
      style={{
        height,
        width,
        ...(style || {}),
        ...cssSizeVars,
      }}
    />
  )
})

export {SkeletonAvatar}
export type {SkeletonAvatarProps}
