import {clsx} from 'clsx'
import {useMergedRefs} from '../hooks'
import React, {useContext, useRef, type ChangeEventHandler, type InputHTMLAttributes, type ReactElement} from 'react'
import type {FormValidationStatus} from '../utils/types/FormValidationStatus'
import {CheckboxGroupContext} from '../CheckboxGroup/CheckboxGroupContext'
import classes from './Checkbox.module.css'
import sharedClasses from './shared.module.css'
import type {WithSlotMarker} from '../utils/types'

export type CheckboxProps = {
  /**
   * Applies an [indeterminate state](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#attr-indeterminate) to the checkbox
   *
   * @default false
   */
  indeterminate?: boolean
  /**
   * Modifies the native disabled state of the checkbox
   */
  disabled?: boolean
  /**
   * Forward a ref to the underlying input element
   */
  ref?: React.RefObject<HTMLInputElement>
  /**
   * Indicates whether the checkbox must be checked
   */
  required?: boolean
  /**
   * Only used to inform ARIA attributes. Individual checkboxes do not have validation styles.
   */
  validationStatus?: FormValidationStatus
  /**
   * A unique value that is never shown to the user.
   * Used during form submission and to identify which checkbox inputs are selected
   */
  value?: string
  /**
   * Overrides the `data-component` attribute. Used by Primer components that render a checkbox.
   *
   * @private
   */
  'data-component'?: string
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value'>

/**
 * An accessible, native checkbox component
 */
const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      checked,
      className,
      defaultChecked,
      indeterminate,
      disabled,
      onChange,
      required,
      validationStatus,
      value,
      ['data-component']: dataComponent,
      ...rest
    },
    ref,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): ReactElement<any> => {
    const checkboxRef = useRef<HTMLInputElement>(null)
    const setIndeterminate = React.useCallback(
      (node: HTMLInputElement | null) => {
        if (node) {
          node.indeterminate = indeterminate || false
        }
      },
      [indeterminate],
    )
    const indeterminateRef = useMergedRefs(checkboxRef, setIndeterminate)
    const mergedRef = useMergedRefs(indeterminateRef, ref)
    const checkboxGroupContext = useContext(CheckboxGroupContext)
    const handleOnChange: ChangeEventHandler<HTMLInputElement> = e => {
      checkboxGroupContext.onChange && checkboxGroupContext.onChange(e)
      onChange && onChange(e)

      if (indeterminate && checkboxRef.current) {
        checkboxRef.current.indeterminate = true
        checkboxRef.current.setAttribute('aria-checked', 'mixed')
      }
    }
    const inputProps = {
      type: 'checkbox',
      disabled,
      ref: mergedRef,
      checked: indeterminate ? false : checked,
      defaultChecked,
      required,
      ['aria-required']: required ? ('true' as const) : ('false' as const),
      ['aria-invalid']: validationStatus === 'error' ? ('true' as const) : ('false' as const),
      onChange: handleOnChange,
      value,
      name: value,
      ...rest,
      'aria-checked': indeterminate ? ('mixed' as const) : undefined,
    }

    return (
      <input
        {...inputProps}
        data-component={dataComponent ?? 'Checkbox'}
        className={clsx(className, sharedClasses.Input, classes.Checkbox)}
      />
    )
  },
)

Checkbox.displayName = 'Checkbox'
;(Checkbox as WithSlotMarker<typeof Checkbox>).__SLOT__ = Symbol('Checkbox')

export default Checkbox as WithSlotMarker<typeof Checkbox>
