import {afterEach, describe, expect, it, vi} from 'vitest'
import {installGuard, uninstallGuard} from './guard'

describe('focus-visible guard', () => {
  afterEach(() => uninstallGuard())

  it('ignores events without a target instead of throwing', () => {
    const register = vi.spyOn(document, 'addEventListener')
    installGuard()
    const listener = vi.fn((event: Event) => (event.target as Node).nodeName)
    document.addEventListener('pointermove', listener)
    const registered = register.mock.calls[0][1] as (event: unknown) => void

    expect(() => registered({})).not.toThrow()
    expect(listener).not.toHaveBeenCalled()
    registered({target: document.body})
    expect(listener).toHaveBeenCalledTimes(1)
    register.mockRestore()
  })

  it('removes wrapped listeners and restores the originals', () => {
    const listener = vi.fn()
    const nativeAdd = document.addEventListener
    installGuard()
    document.addEventListener('click', listener)
    document.removeEventListener('click', listener)
    document.body.click()
    expect(listener).not.toHaveBeenCalled()
    uninstallGuard()
    expect(document.addEventListener).toBe(nativeAdd)
  })
})
