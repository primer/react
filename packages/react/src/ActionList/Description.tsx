import React from 'react'
import Truncate from '../Truncate'
import {ItemContext} from './shared'
import classes from './ActionList.module.css'
import {clsx} from 'clsx'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import type {FCWithSlotMarker} from '../utils/types/Slots'

export type ActionListDescriptionProps = {
  /**
   * Secondary text style variations.
   *
   * - `"inline"` - Secondary text is positioned beside primary text when it fits, or below it otherwise.
   * - `"block"` - Secondary text is positioned below primary text.
   *
   * @default 'inline'
   */
  variant?: 'inline' | 'block'

  /**
   * Class name applied to the description element.
   */
  className?: string
  /**
   * Inline styles applied to the description element.
   */
  style?: React.CSSProperties
  /**
   * Whether the inline description should truncate the text on overflow.
   *
   * @default false
   */
  truncate?: boolean
}

export const Description: FCWithSlotMarker<React.PropsWithChildren<ActionListDescriptionProps>> = ({
  variant = 'inline',
  className,
  truncate,
  style,
  ...props
}) => {
  const {blockDescriptionId, inlineDescriptionId, setTruncatedText, descriptionTruncates, setDescriptionTruncates} =
    React.useContext(ItemContext)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [computedTitle, setComputedTitle] = React.useState<string>('')

  // Item can't read `truncate` when an `asSlot` wrapper sets it.
  useIsomorphicLayoutEffect(() => {
    setDescriptionTruncates?.(Boolean(truncate))
  }, [truncate, setDescriptionTruncates])

  // Extract text content from rendered DOM for tooltip, once Item lays the row out for `truncate`.
  React.useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (truncate && descriptionTruncates !== false && containerRef.current) {
      const el = containerRef.current
      const textContent = el.textContent || ''
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
      setComputedTitle(textContent)
      if (setTruncatedText) {
        setTruncatedText(
          el.scrollWidth > el.clientWidth
            ? typeof props.children === 'string'
              ? props.children
              : textContent
            : undefined,
        )
      }
    }
  }, [truncate, descriptionTruncates, props.children, setTruncatedText])

  const effectiveTitle = typeof props.children === 'string' ? props.children : computedTitle

  if (variant === 'block' || !truncate) {
    return (
      <span
        id={variant === 'block' ? blockDescriptionId : inlineDescriptionId}
        className={clsx(className, classes.Description)}
        style={style}
        data-component="ActionList.Description"
      >
        {props.children}
      </span>
    )
  } else {
    return (
      <Truncate
        ref={containerRef}
        id={inlineDescriptionId}
        className={clsx(className, classes.Description)}
        style={style}
        title={setTruncatedText ? '' : effectiveTitle}
        inline={true}
        maxWidth="100%"
        data-component="ActionList.Description"
      >
        {props.children}
      </Truncate>
    )
  }
}

Description.__SLOT__ = Symbol('ActionList.Description')
