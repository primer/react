import React, {useRef, type PropsWithChildren} from 'react'
import classes from './ButtonGroup.module.css'
import {clsx} from 'clsx'
import {FocusKeys, useFocusZone} from '../hooks/useFocusZone'
import {useMergedRefs} from '../hooks'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

export type ButtonGroupProps = PropsWithChildren<{
  /** The role of the group. Set to `toolbar` to enable arrow key navigation between buttons. */
  role?: string
  /** Class name(s) for custom styling. */
  className?: string
}>

const ButtonGroup = React.forwardRef(function ButtonGroup(
  {as: BaseComponent = 'div', children, className, role, ...rest},
  forwardRef,
) {
  const buttonRef = useRef<HTMLDivElement>(null)
  const mergedRef = useMergedRefs(buttonRef, forwardRef)
  const buttons = React.Children.map(children, (child, index) =>
    // `Children.map` passes `false` and `undefined` as `null`, and an empty item would break the borders of the others
    child === null || child === '' ? null : (
      <div key={index} className={classes.Item}>
        {child}
      </div>
    ),
  )

  useFocusZone({
    containerRef: buttonRef,
    disabled: role !== 'toolbar',
    bindKeys: FocusKeys.ArrowHorizontal,
    focusOutBehavior: 'wrap',
  })

  return (
    <BaseComponent
      ref={mergedRef}
      className={clsx(className, classes.ButtonGroup)}
      role={role}
      {...rest}
      data-component="ButtonGroup"
    >
      {buttons}
    </BaseComponent>
  )
}) as PolymorphicForwardRefComponent<'div', ButtonGroupProps>

ButtonGroup.displayName = 'ButtonGroup'

export default ButtonGroup
