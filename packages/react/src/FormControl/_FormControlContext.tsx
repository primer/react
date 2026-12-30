import {createContext, useContext} from 'react'
import type {FormValidationStatus} from '../utils/types/FormValidationStatus'
import type {FormControlProps} from './FormControl'

export interface FormControlContext extends Pick<FormControlProps, 'disabled' | 'id' | 'required'> {
  captionId?: string
  validationMessageId?: string
  validationStatus?: FormValidationStatus

  /**
   * Determines whether the label is referenced by a form control.
   * This is used to determine whether the `htmlFor` attribute should be set on the label.
   */
  isReferenced?: boolean
  labelId?: string
}

export const FormControlContext = createContext<FormControlContext | null>(null)

/** This is the private/internal interface for subcomponents of `FormControl`. */
export function useFormControlContext(): FormControlContext {
  return useContext(FormControlContext) ?? {}
}

interface FormControlForwardedProps extends Pick<FormControlProps, 'disabled' | 'id' | 'required'> {
  ['aria-describedby']?: string
}

/**
 * Merge `aria-describedby` values into a single space-separated list of ids,
 * preserving order and removing duplicates and empty values. Returns
 * `undefined` when there are no ids, so the attribute is omitted entirely.
 */
export function mergeAriaDescribedBy(...values: Array<string | undefined>): string | undefined {
  const ids = values
    .filter((value): value is string => Boolean(value))
    .flatMap(value => value.trim().split(/\s+/))
    .filter(Boolean)

  const deduped = Array.from(new Set(ids))
  return deduped.length > 0 ? deduped.join(' ') : undefined
}

/**
 * Make any component compatible with `FormControl`'s automatic wiring up of accessibility attributes & validation by
 * reading the props from this hook and merging them with the passed-in props. If used outside of `FormControl`, this
 * hook has no effect.
 *
 * @param externalProps The external props passed to this component. If provided, these props will be merged with the
 * `FormControl` props, with external props taking priority.
 */
export function useFormControlForwardedProps<P>(externalProps: P): P & FormControlForwardedProps {
  const context = useContext(FormControlContext)
  if (!context) return externalProps as P & FormControlForwardedProps

  const externalAriaDescribedBy = (externalProps as {'aria-describedby'?: string} | null | undefined)?.[
    'aria-describedby'
  ]

  return {
    disabled: context.disabled,
    id: context.id,
    required: context.required,
    ...externalProps,
    // Merge rather than let either side win, so a consumer-supplied
    // `aria-describedby` does not drop the caption/validation ids (and
    // vice versa).
    ['aria-describedby']: mergeAriaDescribedBy(externalAriaDescribedBy, context.validationMessageId, context.captionId),
  }
}
