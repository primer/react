import type React from 'react'
import {forwardRef, type ElementType} from 'react'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {getResponsiveAttributes} from '../internal/utils/getResponsiveAttributes'
import classes from './Stack.module.css'
import {clsx} from 'clsx'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

type GapScale = 'none' | 'tight' | 'condensed' | 'cozy' | 'normal' | 'spacious'
type Gap = GapScale | ResponsiveValue<GapScale>

type DirectionScale = 'horizontal' | 'vertical'
type Direction = DirectionScale | ResponsiveValue<DirectionScale>

type AlignScale = 'stretch' | 'start' | 'center' | 'end' | 'baseline'
type Align = AlignScale | ResponsiveValue<AlignScale>

type WrapScale = 'wrap' | 'nowrap' | 'balance'
type Wrap = WrapScale | ResponsiveValue<WrapScale>

type JustifyScale = 'start' | 'center' | 'end' | 'space-between' | 'space-evenly'
type Justify = JustifyScale | ResponsiveValue<JustifyScale>

type PaddingScale = 'none' | 'tight' | 'condensed' | 'cozy' | 'normal' | 'spacious'
type Padding = PaddingScale | ResponsiveValue<PaddingScale>

type StackProps<As> = React.PropsWithChildren<{
  /**
   * Customize the element type of the rendered container
   * @default 'div'
   */
  as?: As

  /**
   * Specify the gap between children elements in the stack
   */
  gap?: Gap

  /**
   * Specify the direction for the stack container
   * @default 'vertical'
   */
  direction?: Direction

  /**
   * Specify the alignment between items in the cross-axis of the direction
   * @default 'stretch'
   */
  align?: Align

  /**
   * Specify whether items are forced onto one line or can wrap onto multiple lines
   * @default 'nowrap'
   */
  wrap?: Wrap

  /**
   * Specify how items will be distributed in the stacking direction
   * @default 'start'
   */
  justify?: Justify

  /**
   * Specify the padding of the stack container
   * @default 'none'
   */
  padding?: Padding

  /**
   * Specify the block (vertical) padding of the stack container.
   * Overrides the block axis of `padding` when both are set.
   */
  paddingBlock?: Padding

  /**
   * Specify the inline (horizontal) padding of the stack container.
   * Overrides the inline axis of `padding` when both are set.
   */
  paddingInline?: Padding

  /** Class name for custom styling */
  className?: string
}>

const Stack = forwardRef(
  (
    {
      as: Component = 'div',
      children,
      align = 'stretch',
      direction = 'vertical',
      gap,
      justify = 'start',
      padding = 'none',
      paddingBlock,
      paddingInline,
      wrap = 'nowrap',
      className,
      ...rest
    },
    forwardedRef,
  ) => {
    return (
      <Component
        ref={forwardedRef}
        {...rest}
        data-component="Stack"
        className={clsx(className, classes.Stack)}
        {...getResponsiveAttributes('gap', gap)}
        {...getResponsiveAttributes('direction', direction)}
        {...getResponsiveAttributes('align', align)}
        {...getResponsiveAttributes('wrap', wrap)}
        {...getResponsiveAttributes('justify', justify)}
        {...getResponsiveAttributes('padding', padding)}
        {...getResponsiveAttributes('padding-block', paddingBlock)}
        {...getResponsiveAttributes('padding-inline', paddingInline)}
      >
        {children}
      </Component>
    )
  },
) as PolymorphicForwardRefComponent<ElementType, StackProps<ElementType>>

type StackItemProps<As> = React.PropsWithChildren<{
  /**
   * Customize the element type of the rendered container
   * @default 'div'
   */
  as?: As

  /**
   * Allow item to keep size or expand to fill the available space
   * @default false
   */
  grow?: boolean | ResponsiveValue<boolean>

  /**
   * Allow item to keep size or shrink to fit the available space
   * @default true
   */
  shrink?: boolean | ResponsiveValue<boolean>

  /** Class name for custom styling */
  className?: string
}>

const StackItem = forwardRef(({as: Component = 'div', children, grow, shrink, className, ...rest}, forwardedRef) => {
  return (
    <Component
      ref={forwardedRef}
      {...rest}
      data-component="StackItem"
      className={clsx(className, classes.StackItem)}
      {...getResponsiveAttributes('grow', grow)}
      {...getResponsiveAttributes('shrink', shrink)}
    >
      {children}
    </Component>
  )
}) as PolymorphicForwardRefComponent<ElementType, StackItemProps<ElementType>>

export {Stack, StackItem}
export type {StackProps, StackItemProps}
