import type React from 'react'
import {forwardRef, useCallback, useContext, useEffect, useRef} from 'react'
import {useAnchoredPosition} from '../hooks'
import type {OverlayProps} from '../Overlay'
import Overlay from '../Overlay'
import type {ComponentProps} from '../utils/types'
import type {WithSlotMarker} from '../utils/types/Slots'
import {AutocompleteContext} from './AutocompleteContext'
import {useMergedRefs} from '../hooks/useMergedRefs'
import VisuallyHidden from '../_VisuallyHidden'

import classes from './AutocompleteOverlay.module.css'
import {clsx} from 'clsx'

type AutocompleteOverlayInternalProps = {
  /**
   * The ref of the element that the position of the menu is based on. By default, the menu is positioned based on the text input
   */
  menuAnchorRef?: React.RefObject<HTMLElement>
  /**
   * Props to be spread on the internal `Overlay` component.
   * @deprecated Pass `Overlay` props directly to `Autocomplete.Overlay` instead.
   */
  overlayProps?: Partial<OverlayProps>
  /**
   * Content rendered inside the overlay, usually an `Autocomplete.Menu`.
   */
  children?: React.ReactNode
} & Partial<OverlayProps> &
  Pick<React.AriaAttributes, 'aria-labelledby'> // TODO: consider making 'aria-labelledby' required

const AutocompleteOverlay: WithSlotMarker<
  React.ForwardRefExoticComponent<
    React.PropsWithoutRef<AutocompleteOverlayInternalProps> & React.RefAttributes<HTMLDivElement>
  >
> = forwardRef<HTMLDivElement, AutocompleteOverlayInternalProps>(function AutocompleteOverlay(
  {menuAnchorRef, overlayProps: oldOverlayProps, children, className, ...newOverlayProps},
  forwardedRef,
) {
  const autocompleteContext = useContext(AutocompleteContext)
  if (autocompleteContext === null) {
    throw new Error('AutocompleteContext returned null values')
  }
  const {ref: legacyOverlayRef, ...overlayProps} = {...oldOverlayProps, ...newOverlayProps}
  const {inputRef, scrollContainerRef, selectedItemLength, setShowMenu, showMenu = false} = autocompleteContext

  const computedAnchorRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const explicit = menuAnchorRef?.current ?? null
    const tokensContainer = inputRef.current
      ? (inputRef.current.closest('[data-prevent-token-wrapping]') as HTMLElement | null)
      : null
    const tokensRoot = tokensContainer?.parentElement ?? null
    computedAnchorRef.current = explicit ?? tokensRoot ?? inputRef.current
  }, [menuAnchorRef, inputRef])

  const {floatingElementRef, position} = useAnchoredPosition(
    {
      side: 'outside-bottom',
      align: 'start',
      anchorElementRef: computedAnchorRef as React.RefObject<HTMLElement>,
    },
    [showMenu, selectedItemLength],
  )

  const mergedScrollContainerRef = useMergedRefs(
    useMergedRefs(forwardedRef, legacyOverlayRef),
    useMergedRefs(scrollContainerRef, floatingElementRef),
  )

  const closeOptionList = useCallback(() => {
    setShowMenu(false)
  }, [setShowMenu])

  if (typeof window === 'undefined') {
    return null
  }

  return showMenu ? (
    <Overlay
      returnFocusRef={inputRef}
      preventFocusOnOpen={true}
      onClickOutside={closeOptionList}
      onEscape={closeOptionList}
      ref={mergedScrollContainerRef}
      top={position?.top}
      left={position?.left}
      className={clsx(classes.Overlay, className)}
      {...overlayProps}
      data-component="Autocomplete.Overlay"
    >
      {children}
    </Overlay>
  ) : (
    // HACK: This ensures AutocompleteMenu is still mounted when closing the menu and all of the hooks inside of it are still called.
    // A better way to do this would be to move the hooks to AutocompleteOverlay or somewhere that won't get unmounted.
    <VisuallyHidden aria-hidden="true">{children}</VisuallyHidden>
  )
})

AutocompleteOverlay.displayName = 'AutocompleteOverlay'

export type AutocompleteOverlayProps = ComponentProps<typeof AutocompleteOverlay>
export default AutocompleteOverlay

AutocompleteOverlay.__SLOT__ = Symbol('Autocomplete.Overlay')
