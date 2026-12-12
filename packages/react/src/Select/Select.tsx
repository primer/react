import React from 'react'
import {clsx} from 'clsx'
import type {StyledWrapperProps} from '../internal/components/TextInputWrapper'
import TextInputWrapper from '../internal/components/TextInputWrapper'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

import classes from './Select.module.css'

export type SelectProps = Omit<
  Omit<React.ComponentProps<'select'>, 'size'> & Omit<StyledWrapperProps, 'variant' | 'contrast'>,
  'multiple' | 'hasLeadingVisual' | 'hasTrailingVisual' | 'as'
> & {
  /**
   * Placeholder text to show when no option is selected. When `required` is set, this option is hidden from the dropdown menu.
   */
  placeholder?: string
}

// Native <select> props come from the `as` element so its ref and event handler types apply. `className` styles the
// wrapper, so it stays a string whatever `as` accepts
type SelectOwnProps = Omit<SelectProps, Exclude<keyof React.ComponentProps<'select'>, 'size' | 'className'>>
// The `SelectProps` signature keeps spreading a `SelectProps` object (whose `ref` allows legacy string refs) working. It
// comes first so prop extraction and docs read the polymorphic signature
type SelectComponent = ((props: SelectProps & {as?: never}) => React.ReactElement | null) &
  PolymorphicForwardRefComponent<'select', SelectOwnProps>

const ArrowIndicatorSVG: React.FC<React.PropsWithChildren<{className?: string}>> = ({className}) => {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="m4.074 9.427 3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.043 9H4.251a.25.25 0 0 0-.177.427ZM4.074 7.47 7.47 4.073a.25.25 0 0 1 .354 0L11.22 7.47a.25.25 0 0 1-.177.426H4.251a.25.25 0 0 1-.177-.426Z" />
    </svg>
  )
}

const ArrowIndicator: React.FC<{className?: string}> = ({className}) => {
  return <ArrowIndicatorSVG className={clsx(classes.ArrowIndicator, className)} />
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps & {as?: React.ElementType}>(
  (
    {
      as: Component = 'select',
      block,
      children,
      className,
      defaultValue,
      disabled,
      placeholder,
      size,
      required,
      validationStatus,
      monospace,
      width,
      minWidth,
      maxWidth,
      ...rest
    },
    ref,
  ) => {
    return (
      <TextInputWrapper
        block={block}
        disabled={disabled}
        size={size}
        validationStatus={validationStatus}
        monospace={monospace}
        width={width}
        minWidth={minWidth}
        maxWidth={maxWidth}
        className={clsx(classes.TextInputWrapper, className)}
      >
        <Component
          {...rest}
          ref={ref}
          required={required}
          disabled={disabled}
          aria-invalid={validationStatus === 'error' ? 'true' : 'false'}
          className={clsx(classes.Select, disabled && classes.Disabled)}
          data-hasplaceholder={Boolean(placeholder)}
          defaultValue={defaultValue ?? placeholder ?? undefined}
          data-component="Select"
        >
          {placeholder && (
            <option value="" disabled={required} hidden={required} data-component="Select.Option">
              {placeholder}
            </option>
          )}
          {children}
        </Component>
        <ArrowIndicator className={classes.ArrowIndicator} />
      </TextInputWrapper>
    )
  },
) as SelectComponent

const Option: React.FC<
  React.PropsWithChildren<
    React.HTMLProps<HTMLOptionElement> & {
      /**
       * The value submitted with the form when this option is selected.
       */
      value: string
    }
  >
> = props => <option {...props} data-component="Select.Option" />

const OptGroup: React.FC<React.PropsWithChildren<React.HTMLProps<HTMLOptGroupElement>>> = props => (
  <optgroup {...props} data-component="Select.OptGroup" />
)

export default Object.assign(Select, {
  __SLOT__: Symbol('Select'),
  Option,
  OptGroup,
})
