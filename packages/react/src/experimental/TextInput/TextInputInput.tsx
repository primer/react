import React from 'react'
import {clsx} from 'clsx'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {RenderPart} from '../../internal/components/RenderPart'
import inputClasses from '../../internal/components/UnstyledTextInput.module.css'
import {joinIds} from '../../internal/utils/joinIds'
import {getRenderElement, type PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {mergeProps} from '../../utils/mergeProps'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {warning} from '../../utils/warning'
import {
  forwardTextInputPart,
  TextInputCounterContext,
  TextInputGroupContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'
import {getIntrinsicTag, isLabelable, isLabelClick} from './textInputUtils'
import classes from './TextInput.module.css'
import {useDevOnlyEffect} from '../../internal/hooks/useDevOnlyEffect'

export type TextInputInputRenderProps = TextInputRenderProps &
  Pick<React.InputHTMLAttributes<HTMLElement>, 'disabled' | 'type' | 'required' | 'value' | 'defaultValue'>

export type TextInputInputProps<As extends React.ElementType = 'input'> = PolymorphicRenderProps<
  'input',
  object,
  TextInputInputRenderProps,
  TextInputState,
  As
>

/** Focuses a custom editor when its FormControl label is clicked, as a `<label for>` does for native inputs. */
function useLabelFocus(enabled: boolean, element: HTMLElement | null) {
  const {labelId, formControlId} = useTextInputContext()
  React.useEffect(() => {
    const root = element?.getRootNode()
    if (!enabled || !labelId || !formControlId || !(root instanceof Document || root instanceof ShadowRoot)) return
    const focusEditor = (event: Event) => {
      if (!event.defaultPrevented && isLabelClick(event.target, labelId, formControlId)) element?.focus()
    }
    root.addEventListener('click', focusEditor)
    return () => root.removeEventListener('click', focusEditor)
  }, [enabled, labelId, formControlId, element])
}

/** An uncontrolled native input reports its length. Controlled inputs pass `characterCount` to Root instead. */
function useInputLength(input: HTMLElement | null, setLength: ((length: number) => void) | undefined) {
  const {inputRef} = useTextInputContext()
  const syncLength = React.useCallback(() => {
    const input = inputRef.current
    if (input && 'value' in input) setLength?.(String(input.value).length)
  }, [inputRef, setLength])
  useIsomorphicLayoutEffect(() => {
    if (!setLength) return
    syncLength()
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return
    const root = input.getRootNode()
    // The form restores its default values after dispatching the reset event.
    const onReset = (event: Event) => {
      if (event.target === input.form) requestAnimationFrame(syncLength)
    }
    root.addEventListener('reset', onReset, true)
    return () => root.removeEventListener('reset', onReset, true)
  }, [input, setLength, syncLength])
  // Read after the consumer's handlers finish normalizing the value.
  return setLength ? () => queueMicrotask(syncLength) : undefined
}

export const TextInputInput = forwardTextInputPart<'input', object, TextInputInputRenderProps>(function TextInputInput(
  {as: Component = 'input', render, className, 'aria-describedby': describedBy, ...props},
  forwardedRef,
) {
  'use memo'
  const {state, labelId, formControlId, setInputElement, setFocused, inputProps: inheritedProps} = useTextInputContext()
  const counter = React.useContext(TextInputCounterContext)
  const group = React.useContext(TextInputGroupContext)
  // A `<label for>` can't name custom editors, so they reference the label instead.
  const tag = getIntrinsicTag(Component, render)
  const needsLabel = !isLabelable(tag)
  const renderElement = getRenderElement<{value?: unknown; 'aria-describedby'?: string}>(render)
  const controlled = props.value !== undefined || renderElement?.props.value !== undefined
  const setLength = controlled ? undefined : counter?.setLength
  // Follow the mounted node for label clicks and the uncontrolled counter.
  const [input, setInput] = React.useState<HTMLElement | null>(null)
  const ref = useMergedRefs<HTMLElement>(
    useMergedRefs<HTMLElement>(setInputElement, needsLabel || setLength ? setInput : null),
    forwardedRef,
  )
  const disabled = inheritedProps.disabled ?? props.disabled
  const disabledEditor = disabled && needsLabel && tag !== undefined
  const required = inheritedProps.required ?? props.required
  const disabledConflict =
    inheritedProps.disabled !== undefined && props.disabled !== undefined && props.disabled !== inheritedProps.disabled
  const requiredConflict =
    inheritedProps.required !== undefined && props.required !== undefined && props.required !== inheritedProps.required
  useDevOnlyEffect(() => {
    warning(disabledConflict, 'TextInput.Input ignores disabled because the field sets it.')
    warning(requiredConflict, 'TextInput.Input ignores required because the field sets it.')
  }, [disabledConflict, requiredConflict])
  useLabelFocus(needsLabel && !disabled, input)
  // Custom editors have no `value` to count.
  const missingCount = counter?.setLength !== undefined && (controlled || (input !== null && !('value' in input)))
  useDevOnlyEffect(() => {
    warning(
      missingCount,
      'TextInput.Root needs `characterCount` when TextInput.Input is controlled or renders a custom editor.',
    )
  }, [missingCount])
  const onInput = useInputLength(input, setLength)
  const ownLabel = props['aria-label'] ?? props['aria-labelledby']
  const inputProps = mergeProps(
    {
      ...inheritedProps,
      ...(needsLabel && ownLabel === undefined ? {'aria-labelledby': labelId} : {}),
      type: 'text',
      'aria-required': required,
      'aria-invalid': state.validationStatus === 'error' ? 'true' : undefined,
      onFocus: () => setFocused(true),
      onBlur: (event: React.FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      },
      onInput,
    },
    props,
  )
  return (
    <>
      {group?.loadingSide === 'leading' && group.loader}
      <RenderPart
        {...inputProps}
        className={clsx(className, inputClasses.Input, classes.Input)}
        ref={ref}
        partOptions={{
          name: 'TextInput.Input',
          as: Component,
          render,
          state,
          fixedProps: {
            ...(formControlId !== undefined && {id: formControlId}),
            ...(disabled !== undefined && {disabled}),
            ...(required !== undefined && {required}),
            ...(disabledEditor && {'aria-disabled': true, contentEditable: false}),
            'aria-describedby': joinIds(
              inheritedProps['aria-describedby'],
              describedBy,
              group?.describedBy,
              counter?.messageId,
              renderElement?.props['aria-describedby'],
            ),
          },
        }}
      />
      {group?.loadingSide === 'trailing' && group.loader}
    </>
  )
})
