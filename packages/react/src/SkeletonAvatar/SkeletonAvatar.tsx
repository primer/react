import type React from 'react'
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
   * Omitted responsive sizes use the default size, except wide falls back to regular.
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

function SkeletonAvatar({
  size = DEFAULT_AVATAR_SIZE,
  square,
  className,
  style,
  height,
  width,
  ref,
  ...rest
}: SkeletonAvatarProps) {
  const responsive = typeof size === 'object'
  const cssSizeVars = {} as Record<string, string>

  if (responsive) {
    cssSizeVars['--avatarSize-narrow'] = `${size.narrow ?? DEFAULT_AVATAR_SIZE}px`
    cssSizeVars['--avatarSize-regular'] = `${size.regular ?? DEFAULT_AVATAR_SIZE}px`
    cssSizeVars['--avatarSize-wide'] = `${size.wide ?? size.regular ?? DEFAULT_AVATAR_SIZE}px`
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
}

export {SkeletonAvatar}
export type {SkeletonAvatarProps}
