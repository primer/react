import {warning} from '../../utils/warning'
import {useDevOnlyEffect} from './useDevOnlyEffect'

/**
 * Warns in development when a polymorphic item receives a function `className`, such as one meant for a router
 * `NavLink`. The item merges `className` with its own classes, so a function is ignored.
 */
export function useFunctionClassNameWarning(componentName: string, className: unknown) {
  const isFunction = typeof className === 'function'

  useDevOnlyEffect(() => {
    warning(
      isFunction,
      '%s: a function `className` is ignored. Pass a string instead. Function values will be a type error in the next major version.',
      componentName,
    )
  }, [isFunction, componentName])
}
