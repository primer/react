import type {RefObject} from 'react'
import {useRef} from 'react'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

// https://gist.github.com/strothj/708afcf4f01dd04de8f49c92e88093c3
export type ResizeObserverCallback = (entries: Array<ResizeObserverEntry>) => void

export interface ResizeObserverEntry {
  contentRect: DOMRectReadOnly
}

export function useResizeObserver<T extends HTMLElement>(
  callback: ResizeObserverCallback,
  target?: RefObject<T | null>,
  depsArray: Array<unknown> = [],
  enabled: boolean = true,
) {
  const savedCallback = useRef(callback)
  const observation = useRef<{
    dependencies: ReadonlyArray<unknown>
    disconnect?: () => void
  } | null>(null)

  useLayoutEffect(() => {
    savedCallback.current = callback
  })

  // Compare committed targets and caller dependencies without reading refs during render.
  useLayoutEffect(() => {
    const targetEl = target ? target.current : document.documentElement
    const dependencies = [targetEl, enabled, ...depsArray]
    if (
      observation.current &&
      dependencies.length === observation.current.dependencies.length &&
      dependencies.every((dependency, index) => {
        return Object.is(dependency, observation.current?.dependencies[index])
      })
    ) {
      return
    }

    observation.current?.disconnect?.()
    const currentObservation: NonNullable<typeof observation.current> = {
      dependencies,
    }
    observation.current = currentObservation

    if (!enabled) {
      return
    }
    if (!targetEl) {
      return
    }

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(entries => {
        savedCallback.current(entries)
      })

      observer.observe(targetEl)

      currentObservation.disconnect = () => {
        observer.disconnect()
      }
    } else {
      let targetClientRect: DOMRect | null = null
      const saveTargetDimensions = () => {
        const currTargetRect = targetEl.getBoundingClientRect()

        if (currTargetRect.width !== targetClientRect?.width || currTargetRect.height !== targetClientRect.height) {
          savedCallback.current([
            {
              contentRect: currTargetRect,
            },
          ])
        }
        targetClientRect = currTargetRect
      }
      // eslint-disable-next-line github/prefer-observers, @eslint-react/web-api/no-leaked-event-listener -- ResizeObserver fallback; observation.disconnect removes the listener on target changes and unmount.
      window.addEventListener('resize', saveTargetDimensions)

      currentObservation.disconnect = () => {
        window.removeEventListener('resize', saveTargetDimensions)
      }
    }
  })

  useLayoutEffect(() => {
    return () => {
      observation.current?.disconnect?.()
      observation.current = null
    }
  }, [])
}
