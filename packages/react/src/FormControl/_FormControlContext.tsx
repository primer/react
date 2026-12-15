import {createContext, useContext} from 'react'
import type {FormValidationStatus} from '../utils/types/FormValidationStatus'
import type {FormControlProps} from './FormControl'
import {mergeIdRefs} from '../internal/utils/idRefs'
import {useConsistentIdReferences} from '../internal/hooks/useConsistentIdReferences'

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
 * Make any component compatible with `FormControl`'s automatic wiring up of accessibility attributes & validation by
 * reading the props from this hook and merging them with the passed-in props. If used outside of `FormControl`, this
 * hook has no effect.
 *
 * @param externalProps The external props passed to this component. If provided, these props will be merged with the
 * `FormControl` props, with external props taking priority except for merged description IDs.
 */
export function useFormControlForwardedProps<P>(externalProps: P): P & FormControlForwardedProps {
  const context = useContext(FormControlContext)
  const consistentIdReferences = useConsistentIdReferences()
  if (!context) return externalProps as P & FormControlForwardedProps

  if (!consistentIdReferences) {
    // primer_react_consistent_id_references off: a consumer aria-describedby replaces the caption and validation
    return {
      disabled: context.disabled,
      id: context.id,
      required: context.required,
      ['aria-describedby']: [context.validationMessageId, context.captionId].filter(Boolean).join(' ') || undefined,
      ...externalProps,
    }
  }

  return {
    disabled: context.disabled,
    id: context.id,
    required: context.required,
    ...externalProps,
    ['aria-describedby']: mergeIdRefs(
      (externalProps as FormControlForwardedProps | null | undefined)?.['aria-describedby'],
      context.validationMessageId,
      context.captionId,
    ),
  }
}
