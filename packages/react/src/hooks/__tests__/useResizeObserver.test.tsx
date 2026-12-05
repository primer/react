import {act, renderHook} from '@testing-library/react'
import {afterEach, expect, it, vi} from 'vitest'
import {useResizeObserver} from '../useResizeObserver'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('keeps callbacks fresh without replacing the observer and reconnects changed targets', () => {
  const observers: Array<{
    callback: ResizeObserverCallback
    observe: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }> = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      disconnect = vi.fn()

      constructor(callback: ResizeObserverCallback) {
        observers.push({
          callback,
          observe: this.observe,
          disconnect: this.disconnect,
        })
      }
    },
  )
  const first = document.createElement('div')
  const second = document.createElement('div')
  const target = {
    current: first,
  }
  const callback = vi.fn()
  const {rerender, unmount} = renderHook(
    ({value, dependency, enabled}) => {
      useResizeObserver(
        entries => {
          callback(value, entries)
        },
        target,
        [dependency],
        enabled,
      )
    },
    {
      initialProps: {
        value: 0,
        dependency: 0,
        enabled: true,
      },
    },
  )
  expect(observers[0].observe).toHaveBeenCalledWith(first)

  rerender({
    value: 1,
    dependency: 0,
    enabled: true,
  })
  observers[0].callback([], {} as ResizeObserver)
  expect(callback).toHaveBeenLastCalledWith(1, [])
  expect(observers).toHaveLength(1)

  target.current = second
  rerender({
    value: 2,
    dependency: 0,
    enabled: true,
  })
  expect(observers[0].disconnect).toHaveBeenCalledOnce()
  expect(observers[1].observe).toHaveBeenCalledWith(second)

  rerender({
    value: 3,
    dependency: 1,
    enabled: true,
  })
  expect(observers[1].disconnect).toHaveBeenCalledOnce()
  expect(observers).toHaveLength(3)

  rerender({
    value: 4,
    dependency: 1,
    enabled: false,
  })
  expect(observers[2].disconnect).toHaveBeenCalledOnce()
  unmount()
  expect(observers[2].disconnect).toHaveBeenCalledOnce()
})

it('reports each distinct fallback size once and removes the resize listener on unmount', () => {
  vi.stubGlobal('ResizeObserver', undefined)
  const target = {
    current: document.createElement('div'),
  }
  const rect = vi.spyOn(target.current, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 50))
  const callback = vi.fn()
  const {unmount} = renderHook(() => {
    useResizeObserver(callback, target)
  })

  act(() => {
    window.dispatchEvent(new Event('resize'))
    window.dispatchEvent(new Event('resize'))
  })
  expect(callback).toHaveBeenCalledOnce()

  rect.mockReturnValue(new DOMRect(0, 0, 200, 50))
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(callback).toHaveBeenCalledTimes(2)
  expect(callback.mock.lastCall?.[0][0].contentRect.width).toBe(200)

  unmount()
  rect.mockReturnValue(new DOMRect(0, 0, 300, 50))
  window.dispatchEvent(new Event('resize'))
  expect(callback).toHaveBeenCalledTimes(2)
})
