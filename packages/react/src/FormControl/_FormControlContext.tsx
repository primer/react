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

/** Input roots that resolve disabled and required from FormControl context. */
export const formControlInputSlot = {__SLOT__: Symbol('FormControl.Input')}

/** This is the private/internal interface for subcomponents of `FormControl`. */
export function useFormControlContext(): FormControlContext {
  return useContext(FormControlContext) ?? {}
}

interface FormControlForwardedProps extends Pick<FormControlProps, 'disabled' | 'id' | 'required'> {
  ['aria-describedby']?: string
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

  return {
    disabled: context.disabled,
    id: context.id,
    required: context.required,
    ['aria-describedby']: [context.validationMessageId, context.captionId].filter(Boolean).join(' ') || undefined,
    ...externalProps,
  }
}
