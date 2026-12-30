import {clsx} from 'clsx'
import type {ComponentRef, ElementType, ForwardedRef} from 'react'
import {fixedForwardRef} from '../utils/modern-polymorphic'
import classes from './TopicTag.module.css'

type TopicTagProps<As extends ElementType> = {
  /**
   * The HTML element or React component to render as the root element
   *
   * @default 'a'
   */
  as?: As

  /**
   * Provide a class name for styling on the outermost element
   */
  className?: string
} & Omit<React.ComponentPropsWithoutRef<As>, 'as' | 'className'>

function TopicTagImpl<As extends ElementType = 'a'>(
  {as, children, className, ...rest}: TopicTagProps<As>,
  ref: ForwardedRef<ComponentRef<ElementType extends As ? 'a' : As>>,
) {
  const BaseComponent = as ?? 'a'
  return (
    <BaseComponent
      data-component="TopicTag"
      {...rest}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as ForwardedRef<any>}
      className={clsx(className, classes.TopicTag)}
    >
      {children}
    </BaseComponent>
  )
}

/** The ref targets the root element (`a` by default). */
const TopicTag = fixedForwardRef(TopicTagImpl)

export {TopicTag}
export type {TopicTagProps}
