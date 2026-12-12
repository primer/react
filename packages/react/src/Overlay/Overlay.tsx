import type {ComponentPropsWithRef, ReactElement} from 'react'
import React, {useEffect, useRef} from 'react'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import type {AriaRole, Merge} from '../utils/types'
import type {TouchOrMouseEvent} from '../hooks'
import {useMergedRefs, useOverlay} from '../hooks'
import Portal from '../Portal'
import type {AnchorSide} from '@primer/behaviors'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import classes from './Overlay.module.css'
import {clsx} from 'clsx'
import {useFeatureFlag} from '../FeatureFlags'
import type {heightMap, widthMap} from './constants'
import {PartElement} from '../internal/components/Part'
import {usePartScope} from '../internal/components/PartContext'

type StyledOverlayProps = {
  /**
   * Sets the width of the overlay, pick from our set list of widths, or pass `auto` to size it to its content. `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `480px`, `xlarge` corresponds to `640px`, `xxlarge` corresponds to `960px`.
   *
   * @default 'auto'
   */
  width?: keyof typeof widthMap
  /**
   * Sets the height of the overlay, pick from our set list of heights, or pass `auto` to size it to its content. `xsmall` corresponds to `192px`, `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `432px`, `xlarge` corresponds to `600px`.
   *
   * @default 'auto'
   */
  height?: keyof typeof heightMap
  /**
   * Sets the maximum height of the overlay, pick from our set list of heights. `xsmall` corresponds to `192px`, `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `432px`, `xlarge` corresponds to `600px`. When unset, the overlay is no taller than the viewport.
   */
  maxHeight?: keyof Omit<typeof heightMap, 'auto' | 'initial'>
  /**
   * Sets the maximum width of the overlay, pick from our set list of widths. `small` corresponds to `256px`, `medium` corresponds to `320px`, `large` corresponds to `480px`, `xlarge` corresponds to `640px`, `xxlarge` corresponds to `960px`.
   */
  maxWidth?: keyof Omit<typeof widthMap, 'auto'>
  visibility?: 'visible' | 'hidden'
  /**
   * Sets the CSS `overflow` of the overlay.
   *
   * @default 'auto'
   */
  overflow?: 'auto' | 'hidden' | 'scroll' | 'visible'
  /**
   * Inline styles applied to the overlay element.
   */
  style?: React.CSSProperties
}

const animationDuration = 200

function getSlideAnimationStartingVector(anchorSide?: AnchorSide): {x: number; y: number} {
  if (anchorSide?.endsWith('bottom')) {
    return {x: 0, y: -1}
  } else if (anchorSide?.endsWith('top')) {
    return {x: 0, y: 1}
  } else if (anchorSide?.endsWith('right')) {
    return {x: -1, y: 0}
  } else if (anchorSide?.endsWith('left')) {
    return {x: 1, y: 0}
  }

  return {x: 0, y: 0}
}

type BaseOverlayProps = {
  /**
   * Sets the visibility of the overlay.
   *
   * @default 'visible'
   */
  visibility?: 'visible' | 'hidden'
  /**
   * Sets a `data-test-id` attribute on the overlay element.
   */
  'data-test-id'?: unknown
  'data-component'?: string
  /**
   * The CSS `position` of the overlay, which sets how it is positioned relative to its `Portal`.
   *
   * @default 'absolute'
   */
  position?: React.CSSProperties['position']
  /**
   * Vertical top position of the overlay, relative to its closest positioned ancestor (often its `Portal`).
   */
  top?: React.CSSProperties['top']
  /**
   * Horizontal left position of the overlay, relative to its closest positioned ancestor (often its `Portal`). Defaults to `0` when `right` is not set.
   */
  left?: React.CSSProperties['left']
  /**
   * Horizontal right position of the overlay, relative to its closest positioned ancestor (often its `Portal`).
   */
  right?: React.CSSProperties['right']
  /**
   * Vertical bottom position of the overlay, relative to its closest positioned ancestor (often its `Portal`).
   */
  bottom?: React.CSSProperties['bottom']
  /**
   * ARIA role of the overlay, most often `dialog` or `menu`.
   *
   * @default 'none'
   */
  role?: AriaRole
  /**
   * Content rendered inside the overlay.
   */
  children?: React.ReactNode
  /**
   * Class name applied to the overlay element.
   */
  className?: string
  /**
   * Sets the responsive variant for narrow screen sizes.
   */
  responsiveVariant?: 'fullscreen' // we only support fullscreen today but we might add bottomsheet in the future
}

type OwnOverlayProps = Merge<StyledOverlayProps, BaseOverlayProps>

/**
 * An `Overlay` is a flexible floating surface, used to display transient content such as menus,
 * selection options, dialogs, and more. Overlays use shadows to express elevation. The `Overlay`
 * component handles all behaviors needed by overlay UIs as well as the common styles that all overlays should have.
 */
export const BaseOverlay = React.forwardRef(
  (
    {
      visibility,
      height,
      width,
      top,
      left,
      right,
      bottom,
      position,
      style: styleFromProps,
      className,
      maxHeight,
      maxWidth,
      as: Component = 'div',
      ...rest
    },
    forwardedRef,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): ReactElement<any> => {
    const Element = usePartScope('overlay') ? PartElement : Component
    return (
      <Element
        {...rest}
        ref={forwardedRef}
        style={
          {
            '--top': typeof top === 'number' ? `${top}px` : top,
            '--left': typeof left === 'number' ? `${left}px` : left,
            '--right': typeof right === 'number' ? `${right}px` : right,
            '--bottom': typeof bottom === 'number' ? `${bottom}px` : bottom,
            position,
            ...styleFromProps,
          } as React.CSSProperties
        }
        {...{
          [`data-width-${width}`]: '',
          [`data-max-width-${maxWidth}`]: maxWidth ? '' : undefined,
          [`data-height-${height}`]: '',
          [`data-max-height-${maxHeight}`]: maxHeight ? '' : undefined,
          [`data-visibility-${visibility}`]: '',
          [`data-overflow-${rest.overflow}`]: rest.overflow ? '' : undefined,
        }}
        className={clsx(className, classes.Overlay)}
      />
    )
  },
) as PolymorphicForwardRefComponent<'div', OwnOverlayProps>

type ContainerProps = {
  /**
   * If provided, the overlay slides into position from this side of the anchor with a brief animation.
   */
  anchorSide?: AnchorSide
  _PrivateDisablePortal?: boolean
  /**
   * Refs to elements whose clicks are ignored by `onClickOutside`. Use it to ignore the element that toggles the overlay so it isn't toggled twice.
   */
  ignoreClickRefs?: React.RefObject<HTMLElement | null>[]
  /**
   * Ref for the element to focus when the overlay opens. If not provided, the first focusable element in the overlay is focused.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>
  /**
   * Called when the user clicks outside of the overlay. Typically sets the overlay's visibility state to `false`.
   */
  onClickOutside: (e: TouchOrMouseEvent) => void
  /**
   * Called when the user presses `Escape`. Typically sets the overlay's visibility state to `false`.
   */
  onEscape: (e: KeyboardEvent) => void
  /**
   * If defined, the overlay is rendered in the named portal. See also `Portal`.
   */
  portalContainerName?: string
  /**
   * When `false`, the overlay's width is capped so it fits within the viewport.
   *
   * @default true
   */
  preventOverflow?: boolean
  /**
   * If `true`, focus is not moved into the overlay when it first mounts, even if `initialFocusRef` is provided.
   *
   * @default false
   */
  preventFocusOnOpen?: boolean
  /**
   * If `true`, focus is not returned to `returnFocusRef` when the overlay unmounts. Consumers must manage focus themselves.
   *
   * @default false
   */
  preventFocusOnClose?: boolean
  /**
   * Ref for the element to focus when the overlay closes.
   */
  returnFocusRef: React.RefObject<HTMLElement | null>
}

type internalOverlayProps = Merge<OwnOverlayProps, ContainerProps>

const Overlay = React.forwardRef<HTMLDivElement, internalOverlayProps>(
  (
    {
      anchorSide,
      _PrivateDisablePortal,
      height = 'auto',
      ignoreClickRefs,
      initialFocusRef,
      left,
      onClickOutside,
      onEscape,
      portalContainerName,
      preventOverflow = true,
      preventFocusOnOpen,
      preventFocusOnClose,
      returnFocusRef,
      right,
      role = 'none',
      visibility = 'visible',
      width = 'auto',
      responsiveVariant,
      ...props
    },
    forwardedRef,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): ReactElement<any> => {
    const overlayRef = useRef<HTMLDivElement>(null)
    const mergedOverlayRef = useMergedRefs(forwardedRef, overlayRef)
    const slideAnimationDistance = 8 // var(--base-size-8), hardcoded to do some math
    const slideAnimationEasing = 'cubic-bezier(0.33, 1, 0.68, 1)'
    const cssAnchorPositioning = useFeatureFlag('primer_react_css_anchor_positioning')

    useOverlay({
      overlayRef,
      returnFocusRef,
      onEscape,
      ignoreClickRefs,
      onClickOutside,
      initialFocusRef,
      preventFocusOnOpen,
      preventFocusOnClose,
    })

    useEffect(() => {
      if (height === 'initial' && overlayRef.current?.clientHeight) {
        overlayRef.current.style.height = `${overlayRef.current.clientHeight}px`
      }
    }, [height])

    useLayoutEffect(() => {
      const {x, y} = getSlideAnimationStartingVector(anchorSide)
      if ((!x && !y) || !overlayRef.current?.animate || visibility === 'hidden') {
        return
      }

      // JS animation is required because Safari does not allow css animations to start paused and then run
      overlayRef.current.animate(
        {transform: [`translate(${slideAnimationDistance * x}px, ${slideAnimationDistance * y}px)`, `translate(0, 0)`]},
        {
          duration: animationDuration,
          easing: slideAnimationEasing,
        },
      )
    }, [anchorSide, slideAnimationDistance, slideAnimationEasing, visibility])

    // To be backwards compatible with the old Overlay, we need to set the left prop if x-position is not specified
    const leftPosition = left === undefined && right === undefined ? 0 : left

    const overlayContent = (
      <BaseOverlay
        role={role}
        width={width}
        data-reflow-container={!preventOverflow ? true : undefined}
        ref={mergedOverlayRef}
        left={leftPosition}
        right={right}
        height={height}
        visibility={visibility}
        data-responsive={responsiveVariant}
        {...props}
      />
    )

    // _PrivateDisablePortal can be used to render the overlay without a Portal.
    // When using CSS anchor positioning, popovers render in the browser's
    // top layer which already escapes stacking contexts, so a Portal is
    // not strictly necessary. However, Portal can still be useful for
    // style isolation. Defaults to false (Portal enabled) for backwards
    // compatibility.
    if (_PrivateDisablePortal && cssAnchorPositioning) {
      return overlayContent
    }

    return <Portal containerName={portalContainerName}>{overlayContent}</Portal>
  },
) as PolymorphicForwardRefComponent<'div', internalOverlayProps>

export type OverlayProps = ComponentPropsWithRef<typeof Overlay>

export default Overlay
