import React from 'react'
import {clsx} from 'clsx'
import {AlertFillIcon} from '@primer/octicons-react'
import {RenderPart} from '../../internal/components/RenderPart'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {getElementRef, getRenderElementProps, resolveRenderProp} from '../../internal/utils/renderPart'
import TextInputWrapper from '../../internal/components/TextInputWrapper'
import LegacyAction, {type TextInputActionProps} from '../../internal/components/TextInputInnerAction'
import TextInputInnerVisualSlot from '../../internal/components/TextInputInnerVisualSlot'
import LegacyTextInput from '../../TextInput/TextInput'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import {useMergedRefs} from '../../hooks/useMergedRefs'
import useIsomorphicLayoutEffect from '../../utils/useIsomorphicLayoutEffect'
import {mergeProps} from '../../utils/mergeProps'
import {getCharacterCountState, SCREEN_READER_DELAY} from '../../utils/character-counter'
import {AriaStatus} from '../../live-region'
import VisuallyHidden from '../../_VisuallyHidden'
import visuallyHiddenClasses from '../../_VisuallyHidden.module.css'
import textClasses from '../../Text/Text.module.css'
import {Tooltip} from '../../TooltipV2'
import {useFormControlContext} from '../../FormControl/_FormControlContext'
import {TextInputContext, TextInputGroupContext, useTextInputContext, type TextInputState} from './TextInputContext'
import {useSlots} from '../../hooks/useSlots'
import inputClasses from '../../internal/components/UnstyledTextInput.module.css'
import counterClasses from '../../TextInput/TextInput.module.css'
import actionClasses from '../../internal/components/TextInputInnerAction.module.css'
import buttonClasses from '../../Button/ButtonBase.module.css'
import classes from './TextInput.module.css'

/** Root supplies state and relationships without rendering an element. */
export type TextInputRootProps = Pick<
  TextInputNonPassthroughProps,
  | 'size'
  | 'validationStatus'
  | 'disabled'
  | 'block'
  | 'monospace'
  | 'contrast'
  | 'loading'
  | 'loaderPosition'
  | 'loaderText'
  | 'characterLimit'
  | 'width'
  | 'minWidth'
  | 'maxWidth'
> &
  Pick<React.ComponentPropsWithoutRef<'input'>, 'id' | 'required' | 'aria-describedby' | 'value' | 'defaultValue'> & {
    /** Authored parts. Put `CharacterCounter` directly in `Root`, or wrap it with `asSlot`. */
    children?: React.ReactNode
  }

type RootImplProps = TextInputRootProps & {
  configured?: {leading: boolean; trailing: boolean; action: boolean}
  variant?: TextInputNonPassthroughProps['variant']
}

export function TextInputRootImpl({
  children,
  id,
  required,
  'aria-describedby': describedBy,
  value,
  defaultValue,
  configured,
  ...options
}: RootImplProps) {
  const formControl = useFormControlContext()
  const [focused, setFocused] = React.useState(false)
  const [length, setLength] = React.useState(() => (configured ? String(defaultValue ?? '').length : undefined))
  const [slots] = useSlots(children, {counter: TextInputCharacterCounter, group: TextInputInputGroup})
  const [groupSlots] = useSlots(
    slots.group && splitRenderChildren(slots.group.props.children, slots.group.props.render).children,
    {input: TextInputInput},
  )
  const authoredValue = getAuthoredValue({value, defaultValue}, groupSlots.input)
  const inputRef = React.useRef<HTMLElement | null>(null)
  const mounted = React.useRef(false)
  useIsomorphicLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const setInputElement = React.useCallback(
    (element: HTMLElement | null) => {
      const previous = inputRef.current
      inputRef.current = element
      if (!element && previous) {
        // A ref can detach and reattach to the same focused node during a single commit.
        queueMicrotask(() => {
          if (mounted.current && inputRef.current !== previous) {
            setFocused(inputRef.current?.matches(':focus-within') ?? false)
          }
        })
      }
    },
    [setFocused],
  )
  const leadingId = React.useId()
  const trailingId = React.useId()
  const loadingId = React.useId()
  const counterId = React.useId()
  const counterMessageId = React.useId()
  const counter = options.characterLimit
    ? getCharacterCountState(
        configured && value !== undefined ? String(value).length : (length ?? String(authoredValue ?? '').length),
        options.characterLimit,
      )
    : undefined
  const state: TextInputState = {
    size: options.size ?? options.variant ?? 'medium',
    validationStatus: counter?.isOverLimit ? 'error' : options.validationStatus,
    disabled: options.disabled ?? false,
    focused,
    loading: options.loading ?? false,
    isOverLimit: counter?.isOverLimit ?? false,
  }
  return (
    <TextInputContext.Provider
      value={{
        state,
        options,
        inputProps: {
          id,
          required,
          'aria-describedby': configured
            ? describedBy
            : Array.from(
                new Set(
                  [formControl.validationMessageId, formControl.captionId, describedBy]
                    .filter(Boolean)
                    .join(' ')
                    .split(' ')
                    .filter(Boolean),
                ),
              ).join(' ') || undefined,
          value,
          defaultValue,
        },
        inputRef,
        setInputElement,
        labelId: configured ? undefined : formControl.labelId,
        formControlId: !configured && formControl.isReferenced ? formControl.id : undefined,
        setFocused,
        setLength,
        hasCounter: Boolean(slots.counter),
        configured,
        leadingId,
        trailingId,
        loadingId,
        counterId,
        counterMessageId,
        counter,
      }}
    >
      {children}
    </TextInputContext.Provider>
  )
}

export const TextInputRoot = Object.assign(
  function TextInputRoot(props: TextInputRootProps) {
    return <TextInputRootImpl {...props} />
  },
  {displayName: 'TextInput.Root', __SLOT__: LegacyTextInput.__SLOT__},
)

// RenderPart renders a render element's own children in place of the part's. Move them into the part so it can add
// its own nodes around them, and pass on a childless copy of the element with the same key and ref.
function splitRenderChildren<Render>(children: React.ReactNode, render: Render) {
  const resolved = resolveRenderProp(render)
  if (!resolved || typeof resolved === 'function') return {children, render}
  const target = resolved as React.ReactElement
  const {children: targetChildren, ...props} = getRenderElementProps(target) as {children?: React.ReactNode}
  if (!('children' in (target.props as object))) return {children, render}
  return {
    children: targetChildren,
    render: React.createElement(target.type, {
      ...props,
      key: target.key ?? undefined,
      ref: getElementRef(target),
    }) as Render,
  }
}

// The value an Input starts with, so the counter is right before it mounts. Input merges Root, then its own props,
// then its render element's props, and a later prop replaces an earlier one even when it is `undefined`.
function getAuthoredValue(
  root: {value?: unknown; defaultValue?: unknown},
  element: React.ReactElement<{value?: unknown; defaultValue?: unknown; render?: unknown}> | undefined,
) {
  const target = element && resolveRenderProp(element.props.render)
  const targetProps = typeof target === 'function' ? undefined : getRenderElementProps(target as React.ReactElement)
  let {value, defaultValue} = root
  for (const layer of [element?.props, targetProps] as Array<{value?: unknown; defaultValue?: unknown} | undefined>) {
    if (layer && 'value' in layer) value = layer.value
    if (layer && 'defaultValue' in layer) defaultValue = layer.defaultValue
  }
  return value ?? defaultValue
}

// A part's ID comes from its render element, then its own `id`, then the ID Root generated for it.
function getPartId(element: React.ReactElement<{id?: string; render?: unknown}> | undefined, fallback: string) {
  if (!element) return undefined
  const target = resolveRenderProp(element.props.render as TextInputVisualProps['render'])
  const targetProps = typeof target === 'function' ? undefined : getRenderElementProps(target)
  const id = targetProps && 'id' in targetProps ? targetProps.id : (element.props.id ?? fallback)
  return typeof id === 'string' ? id : undefined
}

export type TextInputRenderProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.RefCallback<HTMLElement>
}
export type TextInputInputGroupProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

function withoutDataComponent<Props extends object>(props: Props) {
  const rest: Props & {'data-component'?: string} = {...props}
  delete rest['data-component']
  return rest
}

const interactiveSelector = 'button, a, input, textarea, select, [contenteditable], [tabindex]'

// Clicks on other controls in the group, such as an editor's search field, and in portaled content keep their focus.
function clickedOtherControl(event: React.MouseEvent<HTMLElement>, input: HTMLElement | null) {
  const group = event.currentTarget
  if (!(event.target instanceof Node) || !group.contains(event.target)) return true
  const control = event.target instanceof Element ? event.target.closest(interactiveSelector) : null
  return control !== null && control !== input && control !== group && group.contains(control)
}

export const TextInputInputGroup = React.forwardRef<HTMLSpanElement, TextInputInputGroupProps>(
  function TextInputInputGroup(
    {as: Component = 'span', render: authoredRender, className, children: authoredChildren, ...props},
    ref,
  ) {
    const {children, render} = splitRenderChildren(authoredChildren, authoredRender)
    const context = useTextInputContext()
    const {state, options, configured} = context
    const [slots] = useSlots(children, {
      leading: TextInputLeadingVisual,
      trailing: TextInputTrailingVisual,
      actions: [TextInputTrailingAction, {multiple: true}],
    })
    const hasLeading = configured?.leading ?? slots.leading !== undefined
    const hasTrailing = configured?.trailing ?? slots.trailing !== undefined
    const hasAction = configured?.action ?? Boolean(slots.actions?.length)
    const describedBy = clsx(
      getPartId(slots.leading, context.leadingId),
      getPartId(slots.trailing, context.trailingId),
      state.loading && context.loadingId,
    )
    const leadingLoading =
      state.loading && (options.loaderPosition === 'leading' || (options.loaderPosition !== 'trailing' && hasLeading))
    const trailingLoading = state.loading && !leadingLoading
    return (
      <TextInputGroupContext.Provider value={{hasLeading, describedBy}}>
        <TextInputWrapper
          block={options.block}
          contrast={options.contrast}
          disabled={options.disabled}
          monospace={options.monospace}
          size={options.size}
          variant={options.variant}
          width={options.width}
          minWidth={options.minWidth}
          maxWidth={options.maxWidth}
          validationStatus={state.validationStatus}
          isInputFocused={state.focused}
          hasLeadingVisual={hasLeading || leadingLoading}
          hasTrailingVisual={hasTrailing || trailingLoading}
          hasTrailingAction={hasAction}
          className={clsx(className, 'TextInput-wrapper', !configured && classes.InputGroup)}
          renderWrapper={wrapperProps => (
            <RenderPart
              {...mergeProps(
                {
                  // The configured wrapper keeps its `data-component` in the legacy attribute order. RenderPart adds the
                  // composed selector only to targets that can receive it.
                  ...(configured ? wrapperProps : withoutDataComponent(wrapperProps)),
                  'aria-busy': state.loading,
                  'data-composed': configured ? undefined : true,
                  onClick: (event: React.MouseEvent<HTMLElement>) => {
                    const input = context.inputRef.current
                    if (!configured && clickedOtherControl(event, input)) return
                    const type = input?.getAttribute('type')
                    if (event.target !== input || !['date', 'time', 'datetime-local'].includes(type ?? ''))
                      input?.focus()
                  },
                },
                props,
              )}
              ref={ref}
              partOptions={{
                name: 'TextInput.InputGroup',
                as: Component,
                render,
                state,
                dataComponent: configured ? null : undefined,
              }}
            />
          )}
        >
          {!configured && state.loading ? (
            <VisuallyHidden id={context.loadingId}>{options.loaderText ?? 'Loading'}</VisuallyHidden>
          ) : null}
          {!configured && leadingLoading && !hasLeading ? (
            <TextInputInnerVisualSlot
              componentPrefix={null}
              visualPosition="leading"
              hasLoadingIndicator
              showLoadingIndicator
            />
          ) : null}
          {children}
          {!configured && trailingLoading && !hasTrailing ? (
            <TextInputInnerVisualSlot
              componentPrefix={null}
              visualPosition="trailing"
              hasLoadingIndicator
              showLoadingIndicator
            />
          ) : null}
        </TextInputWrapper>
      </TextInputGroupContext.Provider>
    )
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>

export type TextInputInputProps<As extends React.ElementType = 'input'> = PolymorphicRenderProps<
  'input',
  object,
  TextInputInputRenderProps,
  TextInputState,
  As
>

export type TextInputInputRenderProps = TextInputRenderProps &
  Pick<React.InputHTMLAttributes<HTMLElement>, 'disabled' | 'type' | 'required' | 'value' | 'defaultValue'>

function getInputValue(element: HTMLElement | null) {
  return element && 'value' in element ? element.value : element?.textContent
}

const labelableTags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'OUTPUT', 'METER', 'PROGRESS']

export const TextInputInput = React.forwardRef<HTMLInputElement, TextInputInputProps>(function TextInputInput(
  {as: Component = 'input', render, className, 'aria-describedby': describedBy, ...props},
  forwardedRef,
) {
  const context = useTextInputContext()
  const {state, options, formControlId, inputRef, setLength} = context
  const group = React.useContext(TextInputGroupContext)
  const target = resolveRenderProp(render)
  const targetElement = typeof target === 'function' ? undefined : target
  // Server rendering has no ref, so start from the authored element and confirm it once the node mounts.
  const authoredTag = targetElement ? targetElement.type : target ? undefined : Component
  const [needsLabel, setNeedsLabel] = React.useState(
    () => typeof authoredTag !== 'string' || !labelableTags.includes(authoredTag.toUpperCase()),
  )
  const labelRef = React.useCallback((element: HTMLElement | null) => {
    if (element) setNeedsLabel(!labelableTags.includes(element.tagName))
  }, [])
  const controlRef = useMergedRefs<HTMLElement>(context.setInputElement, forwardedRef)
  const ref = useMergedRefs(controlRef, labelRef)
  const targetProps = getRenderElementProps(targetElement) as TextInputInputRenderProps | undefined
  const controlledValue =
    targetProps && 'value' in targetProps
      ? targetProps.value
      : 'value' in props
        ? props.value
        : context.inputProps.value
  // Keep the ID referenced by FormControl.Label, even when a render element supplies its own ID.
  const inputRender =
    formControlId && targetElement && targetProps && 'id' in targetProps
      ? // eslint-disable-next-line @eslint-react/no-clone-element
        React.cloneElement<{id?: string}>(targetElement, {id: formControlId})
      : render
  const hasLabel =
    props['aria-label'] !== undefined ||
    props['aria-labelledby'] !== undefined ||
    targetProps?.['aria-label'] !== undefined ||
    targetProps?.['aria-labelledby'] !== undefined
  useIsomorphicLayoutEffect(() => {
    const {labelId} = context
    if (!needsLabel || !labelId || !formControlId || state.disabled) return
    const root = inputRef.current?.getRootNode()
    if (!(root instanceof Document || root instanceof ShadowRoot)) return
    const focusInput = (event: Event) => {
      if (event.defaultPrevented || !(event.target instanceof Element)) return
      const label = event.target.closest('label')
      if (label?.id !== labelId || label.htmlFor !== formControlId) return
      const control = event.target.closest(interactiveSelector)
      if (!control || control === label || !label.contains(control)) {
        inputRef.current?.focus()
      }
    }
    root.addEventListener('click', focusInput)
    return () => root.removeEventListener('click', focusInput)
  }, [needsLabel, context.labelId, formControlId, state.disabled, inputRef])
  useIsomorphicLayoutEffect(() => {
    if (options.characterLimit) {
      setLength(String(controlledValue ?? getInputValue(inputRef.current) ?? '').length)
    }
  })
  const description =
    clsx(
      context.inputProps['aria-describedby'],
      describedBy,
      group?.describedBy,
      context.hasCounter && options.characterLimit && context.counterMessageId,
    ) || undefined
  const inputProps = mergeProps(
    {
      ...context.inputProps,
      'aria-labelledby': needsLabel && !hasLabel ? context.labelId : undefined,
      disabled: state.disabled,
      type: 'text',
      'aria-required': context.inputProps.required,
      'aria-invalid': state.validationStatus === 'error' ? 'true' : undefined,
      onFocus: () => context.setFocused(true),
      onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) context.setFocused(false)
      },
    },
    props,
  )
  return (
    <RenderPart
      {...inputProps}
      id={formControlId ?? inputProps.id}
      className={clsx(className, inputClasses.Input, classes.Input)}
      aria-describedby={description}
      onInput={(event: React.FormEvent<HTMLInputElement>) => {
        if (options.characterLimit && controlledValue === undefined) {
          const element = event.currentTarget
          // Let the part and render target finish normalizing the value before reading it.
          queueMicrotask(() => {
            if (inputRef.current === element) setLength(String(getInputValue(element) ?? '').length)
          })
        }
        if (!event.defaultPrevented) props.onInput?.(event)
      }}
      ref={ref}
      partOptions={{
        name: 'TextInput.Input',
        as: Component,
        render: inputRender,
        state,
      }}
    />
  )
}) as PolymorphicRenderComponent<'input', object, TextInputInputRenderProps, TextInputState>

export type TextInputVisualProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

function TextInputVisual({
  position,
  forwardedRef,
  as: Component = 'span',
  render,
  children,
  className,
  id: providedId,
  ...props
}: TextInputVisualProps & {position: 'leading' | 'trailing'; forwardedRef: React.ForwardedRef<HTMLSpanElement>}) {
  const context = useTextInputContext()
  const id = providedId ?? (position === 'leading' ? context.leadingId : context.trailingId)
  const hasLeading = React.useContext(TextInputGroupContext)?.hasLeading ?? false
  const loadingPosition = context.options.loaderPosition ?? (hasLeading ? 'leading' : 'trailing')
  const showLoading =
    context.state.loading &&
    (loadingPosition === position ||
      (loadingPosition === 'auto' && (hasLeading ? position === 'leading' : position === 'trailing')))
  return (
    <RenderPart
      aria-hidden="true"
      {...props}
      id={id}
      ref={forwardedRef}
      className={clsx('TextInput-icon', className)}
      partOptions={{
        name: position === 'leading' ? 'TextInput.LeadingVisual' : 'TextInput.TrailingVisual',
        as: Component,
        render,
        state: context.state,
      }}
    >
      <TextInputInnerVisualSlot
        componentPrefix={null}
        visualPosition={position}
        hasLoadingIndicator={typeof context.options.loading === 'boolean'}
        showLoadingIndicator={showLoading}
      >
        {children}
      </TextInputInnerVisualSlot>
    </RenderPart>
  )
}

export const TextInputLeadingVisual = React.forwardRef<HTMLSpanElement, TextInputVisualProps>(
  function TextInputLeadingVisual(props, ref) {
    return <TextInputVisual {...props} position="leading" forwardedRef={ref} />
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
export const TextInputTrailingVisual = React.forwardRef<HTMLSpanElement, TextInputVisualProps>(
  function TextInputTrailingVisual(props, ref) {
    return <TextInputVisual {...props} position="trailing" forwardedRef={ref} />
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>

type ActionOwnProps = Omit<TextInputActionProps, keyof React.ComponentPropsWithRef<'button'>> & {
  /** Accessible name and tooltip text. */
  'aria-label'?: string
}
type ActionRenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & Pick<TextInputRenderProps, 'ref'>
export type TextInputTrailingActionProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  ActionOwnProps,
  ActionRenderProps,
  TextInputState,
  As
>

export const TextInputTrailingAction = React.forwardRef<HTMLButtonElement, TextInputTrailingActionProps>(
  function TextInputTrailingAction(
    {as: Component, render, icon: Icon, tooltipDirection, className, variant = 'invisible', ...props},
    ref,
  ) {
    const context = React.useContext(TextInputContext)
    if (render === undefined && Component === undefined) {
      return (
        <LegacyAction
          disabled={context?.configured ? undefined : context?.options.disabled}
          {...(!context?.configured
            ? {'data-component': 'TextInput.TrailingAction', 'data-icon-only': Boolean(Icon && !props.children)}
            : {})}
          {...props}
          icon={Icon}
          tooltipDirection={tooltipDirection}
          className={clsx(className, !context?.configured && classes.Action)}
          variant={variant}
          ref={ref}
        />
      )
    }
    const target = resolveRenderProp(render)
    const targetProps = getRenderElementProps(typeof target === 'function' ? undefined : target) as
      | React.ButtonHTMLAttributes<HTMLButtonElement>
      | undefined
    // Match RenderPart's precedence: an explicit prop, even `undefined`, replaces the inherited value.
    const disabled =
      targetProps && 'disabled' in targetProps
        ? targetProps.disabled
        : 'disabled' in props
          ? props.disabled
          : context?.options.disabled
    const targetType = target && typeof target !== 'function' ? target.type : (Component ?? 'button')
    const nativeButton = typeof target !== 'function' && targetType === 'button'
    const iconOnly = Boolean(Icon && !props.children && !targetProps?.children)
    const label = props['aria-label']
    const tooltipLabel =
      label &&
      typeof render !== 'function' &&
      !targetProps?.['aria-label'] &&
      !targetProps?.['aria-labelledby'] &&
      !disabled
        ? label
        : undefined
    const element = (
      <RenderPart
        type="button"
        disabled={context?.options.disabled}
        data-size="small"
        data-variant={variant}
        data-no-visuals="true"
        data-icon-only={iconOnly}
        {...props}
        aria-label={tooltipLabel ? undefined : label}
        aria-disabled={!nativeButton && disabled ? true : props['aria-disabled']}
        onClick={disabled ? event => event.preventDefault() : props.onClick}
        onAuxClick={disabled ? event => event.preventDefault() : props.onAuxClick}
        ref={ref}
        className={clsx(
          buttonClasses.ButtonBase,
          iconOnly && buttonClasses.IconButton,
          variant === 'invisible' && actionClasses.Invisible,
          classes.Action,
          className,
        )}
        partOptions={{
          name: 'TextInput.TrailingAction',
          as: Component ?? 'button',
          render,
          state: context?.state ?? {
            size: 'medium',
            disabled: false,
            focused: false,
            loading: false,
            isOverLimit: false,
          },
        }}
      >
        {iconOnly && Icon ? <Icon /> : props.children}
      </RenderPart>
    )
    return (
      <span className={clsx('TextInput-action', actionClasses.TextInputAction)} data-component="TextInput.Action">
        {tooltipLabel ? (
          <Tooltip text={tooltipLabel} type="label" direction={tooltipDirection}>
            {element}
          </Tooltip>
        ) : (
          element
        )}
      </span>
    )
  },
) as PolymorphicRenderComponent<'button', ActionOwnProps, ActionRenderProps, TextInputState>

export type TextInputCharacterCounterProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  object,
  TextInputRenderProps,
  TextInputState,
  As
>

export const TextInputCharacterCounter = React.forwardRef<HTMLSpanElement, TextInputCharacterCounterProps>(
  function TextInputCharacterCounter({as: Component = 'span', render, className, ...props}, ref) {
    const context = useTextInputContext()
    const {options, state, counter} = context
    if (!options.characterLimit) return null
    const counterClassName = clsx(
      counterClasses.CharacterCounter,
      state.isOverLimit && counterClasses['CharacterCounter--error'],
      className,
      textClasses.Text,
    )
    return (
      <>
        <AriaStatus
          announceOnShow={false}
          delayMs={SCREEN_READER_DELAY}
          className={visuallyHiddenClasses.InternalVisuallyHidden}
        >
          {counter?.message}
        </AriaStatus>
        <VisuallyHidden id={context.counterMessageId}>
          You can enter up to {options.characterLimit} {options.characterLimit === 1 ? 'character' : 'characters'}
        </VisuallyHidden>
        <RenderPart
          {...(context.configured
            ? {className: counterClassName, 'data-component': 'TextInput.CharacterCounter', 'data-size': 'small'}
            : undefined)}
          aria-hidden="true"
          id={context.counterId}
          data-size="small"
          {...props}
          className={counterClassName}
          ref={ref}
          partOptions={{
            name: 'TextInput.CharacterCounter',
            as: Component,
            render,
            state,
            // Configured counters set `data-component` first to match the stable TextInput's attribute order.
            dataComponent: context.configured ? null : undefined,
          }}
        >
          {state.isOverLimit && <AlertFillIcon size={16} />}
          {counter?.message}
        </RenderPart>
      </>
    )
  },
) as PolymorphicRenderComponent<'span', object, TextInputRenderProps, TextInputState>
