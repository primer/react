import {render, renderHook} from '@testing-library/react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {FeatureFlags} from '../../../FeatureFlags'
import {useDevOnlyEffect} from '../useDevOnlyEffect'
import {useInvariant} from '../useInvariant'
import {useWarning} from '../useWarning'

const environment = vi.hoisted(() => ({developmentBuild: true}))

vi.mock(import('../../../utils/environment'), async importOriginal => ({
  ...(await importOriginal()),
  isDevelopmentBuild: () => environment.developmentBuild,
}))

function DevOnlyEffect({effect}: {effect: () => void}) {
  useDevOnlyEffect(effect, [effect])
  return null
}

function renderChecks(flags: Record<string, boolean> = {}) {
  const devEffect = vi.fn()
  const {result} = renderHook(
    () => {
      useDevOnlyEffect(devEffect, [])
      return {invariant: useInvariant(), warning: useWarning()}
    },
    {wrapper: ({children}) => <FeatureFlags flags={flags}>{children}</FeatureFlags>},
  )
  const {invariant, warning} = result.current
  const throwsInvariant = () => invariant(false, 'invariant %s', 'message')

  warning(true, 'warning %s', 'message')
  return {devEffect, throwsInvariant}
}

describe('dev mode and strict mode', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    environment.developmentBuild = true
    warnSpy.mockRestore()
  })

  it('runs every check in a development build', () => {
    const {devEffect, throwsInvariant} = renderChecks()

    expect(throwsInvariant).toThrow('invariant message')
    expect(warnSpy).toHaveBeenCalledWith('Warning:', 'warning message')
    expect(devEffect).toHaveBeenCalledTimes(1)
  })

  describe('in a production build', () => {
    beforeEach(() => {
      environment.developmentBuild = false
    })

    it('skips every check when both flags are off', () => {
      const {devEffect, throwsInvariant} = renderChecks()

      expect(throwsInvariant).not.toThrow()
      expect(warnSpy).not.toHaveBeenCalled()
      expect(devEffect).not.toHaveBeenCalled()
    })

    it('runs every check when primer_react_dev_mode is on', () => {
      const {devEffect, throwsInvariant} = renderChecks({primer_react_dev_mode: true})

      expect(throwsInvariant).toThrow('invariant message')
      expect(warnSpy).toHaveBeenCalledWith('Warning:', 'warning message')
      expect(devEffect).toHaveBeenCalledTimes(1)
    })

    it('runs and cleans up development-only effects as dev mode toggles', () => {
      const cleanup = vi.fn()
      const devEffect = vi.fn(() => cleanup)
      const renderWithDevMode = (devMode: boolean) => (
        <FeatureFlags flags={{primer_react_dev_mode: devMode}}>
          <DevOnlyEffect effect={devEffect} />
        </FeatureFlags>
      )
      const {rerender, unmount} = render(renderWithDevMode(true))
      expect(devEffect).toHaveBeenCalledTimes(1)

      rerender(renderWithDevMode(false))
      expect(cleanup).toHaveBeenCalledTimes(1)
      expect(devEffect).toHaveBeenCalledTimes(1)

      rerender(renderWithDevMode(true))
      expect(devEffect).toHaveBeenCalledTimes(2)

      unmount()
      expect(cleanup).toHaveBeenCalledTimes(2)
    })

    it('only throws invariants when primer_react_strict_mode is on', () => {
      const {devEffect, throwsInvariant} = renderChecks({primer_react_strict_mode: true})

      expect(throwsInvariant).toThrow('invariant message')
      expect(warnSpy).not.toHaveBeenCalled()
      expect(devEffect).not.toHaveBeenCalled()
    })
  })
})
