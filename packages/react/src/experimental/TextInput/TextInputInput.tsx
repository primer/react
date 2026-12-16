import React from 'react'
import {clsx} from 'clsx'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import {RenderPart} from '../../internal/components/RenderPart'
import inputClasses from '../../internal/components/UnstyledTextInput.module.css'
import {joinIds} from '../../internal/utils/joinIds'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {mergeProps} from '../../utils/mergeProps'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {
  TextInputGroupContext,
  useTextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'
import {getInputLength, getIntrinsicTag, isLabelable, isLabelClick} from './textInputUtils'
import classes from './TextInput.module.css'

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

/** Keeps the character count in sync with the input, including custom editors and normalized values. */
function useInputLength(enabled: boolean) {
  const {inputRef, setLength} = useTextInputContext()
  // Controlled values and custom editors update the DOM without an input event.
  useIsomorphicLayoutEffect(() => {
    if (enabled) setLength(getInputLength(inputRef.current))
  })
  return React.useCallback(
    (event: React.FormEvent<HTMLElement>) => {
      if (!enabled) return
      const element = event.currentTarget
      // Read the value after the consumer's handlers finish normalizing it.
      queueMicrotask(() => {
        if (inputRef.current === element) setLength(getInputLength(element))
      })
    },
    [enabled, inputRef, setLength],
  )
}

export const TextInputInput = React.forwardRef<HTMLInputElement, TextInputInputProps>(function TextInputInput(
  {as: Component = 'input', render, className, 'aria-describedby': describedBy, ...props},
  forwardedRef,
) {
  const {
    state,
    options: {characterLimit},
    labelId,
    formControlId,
    setInputElement,
    setFocused,
    inputProps: inheritedProps,
    hasCounter,
    counterMessageId,
  } = useTextInputContext()
  const group = React.useContext(TextInputGroupContext)
  // A `<label for>` can't name custom editors, so they reference the label instead.
  const needsLabel = !isLabelable(getIntrinsicTag(Component, render))
  // State, so a custom editor that mounts its node later still gets the label listener.
  const [editor, setEditor] = React.useState<HTMLElement | null>(null)
  const ref = useMergedRefs<HTMLElement>(
    useMergedRefs<HTMLElement>(setInputElement, needsLabel ? setEditor : null),
    forwardedRef,
  )
  useLabelFocus(needsLabel && !state.disabled, editor)
  const onInput = useInputLength(Boolean(characterLimit))
  const ownLabel = props['aria-label'] ?? props['aria-labelledby']
  const inputProps = mergeProps(
    {
      ...inheritedProps,
      ...(needsLabel && ownLabel === undefined ? {'aria-labelledby': labelId} : {}),
      disabled: state.disabled,
      type: 'text',
      'aria-required': inheritedProps.required,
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
        aria-describedby={joinIds(
          inheritedProps['aria-describedby'],
          describedBy,
          group?.describedBy,
          hasCounter && Boolean(characterLimit) && counterMessageId,
        )}
        ref={ref}
        partOptions={{
          name: 'TextInput.Input',
          as: Component,
          render,
          state,
          fixedId: formControlId,
          // FormControl, visual and counter descriptions stay when a render element adds its own.
          joinDescriptions: true,
        }}
      />
      {group?.loadingSide === 'trailing' && group.loader}
    </>
  )
}) as PolymorphicRenderComponent<'input', object, TextInputInputRenderProps, TextInputState>
