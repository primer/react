import {useDevMode} from './useDevMode'

function noop() {}

// Inspired by warning by fbjs
// @see https://github.com/facebook/fbjs/blob/main/packages/fbjs/src/__forks__/warning.js
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function warning(condition: any, format: string, ...args: Array<any>) {
  if (condition) {
    let index = 0
    const message = format.replace(/%s/g, () => {
      return args[index++]
    })
    // eslint-disable-next-line no-console, primer-local/console-warning
    console.warn('Warning:', message)
  }
}

/**
 * Returns a `warning()` helper that logs when dev mode is on, and a no-op
 * otherwise.
 */
export function useWarning(): typeof warning {
  return useDevMode() ? warning : noop
}
