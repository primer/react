import {describe, expect, it, vi} from 'vitest'
import Portal, {registerPortalRoot, PortalContext} from '../Portal/index'

import {act, render} from '@testing-library/react'
import BaseStyles from '../BaseStyles'
import React from 'react'
import {hydrateRoot, type Root} from 'react-dom/client'
import {renderToString} from 'react-dom/server'

const renderOnServer = (children: React.ReactNode) => {
  const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

  try {
    return renderToString(children)
  } finally {
    consoleErrorSpy.mockRestore()
  }
}

describe('Portal', () => {
  it('renders nothing during server rendering', () => {
    // React's server renderer throws when it encounters a portal, so `Portal` has
    // to render nothing while server rendering.
    expect(renderOnServer(<Portal>portal content</Portal>)).toEqual('')
  })

  it('preserves generated IDs during hydration', async () => {
    const Id = ({name}: {name: string}) => {
      const id = React.useId()
      return <div id={id} data-name={name} />
    }
    const App = () => (
      <>
        <Id name="before" />
        <Portal>
          <Id name="portal" />
        </Portal>
        <Id name="after" />
      </>
    )
    const container = document.createElement('div')
    container.innerHTML = renderOnServer(<App />)
    document.body.appendChild(container)

    const serverIds = Array.from(container.querySelectorAll('[data-name]'), element => element.id)
    const recoverableErrors: unknown[] = []
    let root: Root | undefined

    try {
      await act(async () => {
        root = hydrateRoot(container, <App />, {
          onRecoverableError: error => recoverableErrors.push(error),
        })
      })

      expect(recoverableErrors).toEqual([])
      expect(Array.from(container.querySelectorAll('[data-name]'), element => element.id)).toEqual(serverIds)
      expect(document.querySelector('[data-name="portal"]')).toBeInstanceOf(HTMLElement)
    } finally {
      await act(async () => root?.unmount())
      container.remove()
    }
  })

  it('mounts children in the same commit as the Portal', () => {
    const refPerCommit: Array<HTMLElement | null> = []

    const App = () => {
      const ref = React.useRef<HTMLDivElement>(null)

      // Intentionally no dependency array, so this runs after every commit and the
      // length of `refPerCommit` is also the number of commits.
      React.useLayoutEffect(() => {
        refPerCommit.push(ref.current)
      })

      return (
        <Portal>
          <div ref={ref}>portal content</div>
        </Portal>
      )
    }

    const {baseElement} = render(<App />)

    // A single entry proves the Portal did not need a second pass, and a populated
    // ref proves the children mounted in the same commit as the Portal itself.
    expect(refPerCommit).toEqual([expect.any(HTMLDivElement)])

    baseElement.innerHTML = ''
  })

  it('connects its children before their layout effects run', () => {
    const connected: Array<[string, boolean]> = []
    const Probe = ({name}: {name: string}) => {
      const ref = React.useRef<HTMLDivElement>(null)
      React.useLayoutEffect(() => {
        connected.push([name, ref.current!.isConnected])
      }, [name])
      return <div ref={ref} />
    }
    render(
      <React.StrictMode>
        <Portal>
          <Probe name="outer" />
          <Portal>
            <Probe name="nested" />
          </Portal>
        </Portal>
      </React.StrictMode>,
    )

    expect(new Set(connected.map(([name]) => name))).toEqual(new Set(['outer', 'nested']))
    expect(connected.every(([, isConnected]) => isConnected)).toBe(true)
  })

  it('connects its children before their layout effects run after hydration and a containerName change', async () => {
    const connected: boolean[] = []
    const Probe = ({containerName}: {containerName?: string}) => {
      const ref = React.useRef<HTMLDivElement>(null)
      React.useLayoutEffect(() => {
        connected.push(ref.current!.isConnected)
      }, [containerName])
      return <div ref={ref} />
    }
    const App = ({containerName}: {containerName?: string}) => (
      <Portal containerName={containerName}>
        <Probe containerName={containerName} />
      </Portal>
    )
    const namedRoot = document.createElement('div')
    document.body.appendChild(namedRoot)
    registerPortalRoot(namedRoot, 'connectedOnChange')
    const container = document.createElement('div')
    container.innerHTML = renderOnServer(<App />)
    document.body.appendChild(container)
    let root: Root | undefined

    try {
      await act(async () => {
        root = hydrateRoot(container, <App />)
      })
      await act(async () => root?.render(<App containerName="connectedOnChange" />))

      expect(connected).toEqual([true, true])
      expect(namedRoot.children).toHaveLength(1)
    } finally {
      await act(async () => root?.unmount())
      container.remove()
      namedRoot.remove()
    }
  })

  it('renders into a container that an earlier sibling registers from its ref', () => {
    const onMount = vi.fn()
    const {container} = render(
      <>
        <div data-container ref={node => (node ? registerPortalRoot(node, 'registeredFromRef') : undefined)} />
        <Portal containerName="registeredFromRef" onMount={onMount}>
          portal content
        </Portal>
      </>,
    )

    expect(container.querySelector('[data-container]')).toHaveTextContent('portal content')
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('calls onMount after its children mount', () => {
    const calls: string[] = []
    const Child = () => {
      React.useLayoutEffect(() => {
        calls.push('child')
      }, [])
      return null
    }
    render(
      <Portal onMount={() => calls.push('onMount')}>
        <Child />
      </Portal>,
    )

    expect(calls).toEqual(['child', 'onMount'])
  })

  it('throws without calling onMount when the container is not registered', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onMount = vi.fn()

    try {
      expect(() =>
        render(
          <Portal containerName="neverRegistered" onMount={onMount}>
            portal content
          </Portal>,
        ),
      ).toThrow("Portal container 'neverRegistered' is not yet registered")
      expect(onMount).not.toHaveBeenCalled()
    } finally {
      consoleErrorSpy.mockRestore()
    }
  })

  it('removes its host element from the portal root when unmounted', () => {
    const {baseElement, unmount} = render(<Portal>portal content</Portal>)
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')

    expect(generatedRoot?.querySelectorAll('[data-component="Portal"]')).toHaveLength(1)

    unmount()

    expect(generatedRoot?.querySelectorAll('[data-component="Portal"]')).toHaveLength(0)

    baseElement.innerHTML = ''
  })

  it('attaches a single host element under StrictMode, which remounts effects', () => {
    const {baseElement} = render(
      <React.StrictMode>
        <Portal>portal content</Portal>
      </React.StrictMode>,
    )
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')

    expect(generatedRoot?.querySelectorAll('[data-component="Portal"]')).toHaveLength(1)
    expect(generatedRoot?.textContent.trim()).toEqual('portal content')

    baseElement.innerHTML = ''
  })

  it('moves the portal when containerName changes', () => {
    const {baseElement} = render(
      <main>
        <div id="rootA" />
        <div id="rootB" />
      </main>,
    )
    const rootA = baseElement.querySelector('#rootA')!
    const rootB = baseElement.querySelector('#rootB')!
    registerPortalRoot(rootA, 'rootA')
    registerPortalRoot(rootB, 'rootB')

    const {rerender} = render(<Portal containerName="rootA">portal content</Portal>)

    expect(rootA.textContent.trim()).toEqual('portal content')
    expect(rootB.textContent.trim()).toEqual('')

    rerender(<Portal containerName="rootB">portal content</Portal>)

    expect(rootA.querySelectorAll('[data-component="Portal"]')).toHaveLength(0)
    expect(rootB.textContent.trim()).toEqual('portal content')

    baseElement.innerHTML = ''
  })

  it('renders a default portal into document.body (no BaseStyles present)', () => {
    const {baseElement} = render(<Portal>123test123</Portal>)
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')
    expect(generatedRoot).toBeInstanceOf(HTMLElement)
    expect(generatedRoot?.textContent.trim()).toEqual('123test123')

    const portalNode = generatedRoot?.querySelector('[data-component="Portal"]')
    expect(portalNode).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('renders a default portal into nearest BaseStyles element', () => {
    const toRender = (
      <div id="renderedRoot">
        <BaseStyles>
          <div id="baseStylesRoot">
            <Portal>123test123</Portal>
          </div>
        </BaseStyles>
      </div>
    )

    const {baseElement} = render(toRender)
    const baseStylesRoot = baseElement.querySelector('#baseStylesRoot')
    const baseStylesElement = baseStylesRoot?.parentElement
    const generatedRoot = baseStylesElement?.querySelector('#__primerPortalRoot__')

    expect(baseStylesRoot).toBeInstanceOf(HTMLElement)
    expect(baseStylesElement).toBeInstanceOf(HTMLElement)
    expect(generatedRoot).toBeInstanceOf(HTMLElement)
    expect(generatedRoot?.textContent.trim()).toEqual('123test123')

    const portalNode = generatedRoot?.querySelector('[data-component="Portal"]')
    expect(portalNode).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('renders into the custom portal root (default root name - declarative)', () => {
    const toRender = (
      <div id="renderedRoot">
        <div id="__primerPortalRoot__"></div>
        <Portal>123test123</Portal>
      </div>
    )
    const {baseElement} = render(toRender)
    const renderedRoot = baseElement.querySelector('#renderedRoot')
    const portalRoot = renderedRoot?.querySelector('#__primerPortalRoot__')

    expect(portalRoot).toBeInstanceOf(HTMLElement)
    expect(portalRoot?.textContent.trim()).toEqual('123test123')

    const portalNode = portalRoot?.querySelector('[data-component="Portal"]')
    expect(portalNode).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('calls onMount once, and does not remount when an inline onMount changes identity', () => {
    const onMount = vi.fn()

    const {baseElement, rerender} = render(<Portal onMount={() => onMount()}>portal content</Portal>)
    const portalNode = baseElement.querySelector('[data-component="Portal"]')

    expect(onMount).toHaveBeenCalledTimes(1)

    // A new `onMount` function identity must not detach and re-attach the portal,
    // which would unmount and remount every portaled DOM node.
    rerender(<Portal onMount={() => onMount()}>portal content</Portal>)

    expect(onMount).toHaveBeenCalledTimes(1)
    expect(baseElement.querySelector('[data-component="Portal"]')).toBe(portalNode)

    baseElement.innerHTML = ''
  })

  it('renders into the custom portal root (default root name - imperative)', () => {
    const portalRootJSX = <div id="myPortalRoot"></div>
    let {baseElement} = render(portalRootJSX)
    const portalRoot = baseElement.querySelector('#myPortalRoot')
    expect(portalRoot).toBeInstanceOf(HTMLElement)

    registerPortalRoot(baseElement.querySelector('#myPortalRoot')!)

    const toRender = <Portal>123test123</Portal>
    ;({baseElement} = render(toRender))
    expect(portalRoot?.textContent.trim()).toEqual('123test123')

    const portalNode = portalRoot?.querySelector('[data-component="Portal"]')
    expect(portalNode).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('renders into multiple custom portal roots (named)', () => {
    const portalRootJSX = (
      <main>
        <div id="myPortalRoot1"></div>
        <div id="myPortalRoot2"></div>
      </main>
    )
    let {baseElement} = render(portalRootJSX)
    const fancyPortalRoot1 = baseElement.querySelector('#myPortalRoot1')
    const fancyPortalRoot2 = baseElement.querySelector('#myPortalRoot2')
    expect(fancyPortalRoot1).toBeInstanceOf(HTMLElement)
    expect(fancyPortalRoot2).toBeInstanceOf(HTMLElement)

    registerPortalRoot(baseElement.querySelector('#myPortalRoot1')!, 'fancyPortal1')
    registerPortalRoot(baseElement.querySelector('#myPortalRoot2')!, 'fancyPortal2')

    const toRender = (
      <>
        <Portal>123test123</Portal>
        <Portal containerName="fancyPortal1">456test456</Portal>
        <Portal containerName="fancyPortal2">789test789</Portal>
      </>
    )
    ;({baseElement} = render(toRender))
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')
    expect(generatedRoot?.textContent.trim()).toEqual('123test123')
    expect(fancyPortalRoot1?.textContent.trim()).toEqual('456test456')
    expect(fancyPortalRoot2?.textContent.trim()).toEqual('789test789')

    const portalNodeDefault = generatedRoot?.querySelector('[data-component="Portal"]')
    expect(portalNodeDefault).toBeInstanceOf(HTMLElement)
    const portalNode1 = fancyPortalRoot1?.querySelector('[data-component="Portal"]')
    expect(portalNode1).toBeInstanceOf(HTMLElement)
    const portalNode2 = fancyPortalRoot2?.querySelector('[data-component="Portal"]')
    expect(portalNode2).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('renders into custom portal when PortalContext is supplied with portalContainerName', () => {
    // Create and register a custom portal root
    const customPortalRoot = document.createElement('div')
    customPortalRoot.id = 'customContextPortal'
    document.body.appendChild(customPortalRoot)
    registerPortalRoot(customPortalRoot, 'customContext')

    const toRender = (
      <PortalContext.Provider value={{portalContainerName: 'customContext'}}>
        <Portal>context-portal-content</Portal>
      </PortalContext.Provider>
    )

    render(toRender)

    expect(customPortalRoot.textContent.trim()).toEqual('context-portal-content')
    expect(customPortalRoot.querySelector('[data-component="Portal"]')).toBeInstanceOf(HTMLElement)

    // Cleanup
    document.body.removeChild(customPortalRoot)
  })

  it('renders into default portal when PortalContext does not specify portalContainerName', () => {
    const toRender = (
      <PortalContext.Provider value={{}}>
        <Portal>default-portal-content</Portal>
      </PortalContext.Provider>
    )

    const {baseElement} = render(toRender)
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')

    expect(generatedRoot).toBeInstanceOf(HTMLElement)
    expect(generatedRoot?.textContent.trim()).toEqual('default-portal-content')
    expect(generatedRoot?.querySelector('[data-component="Portal"]')).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('renders into default portal when PortalContext portalContainerName is undefined', () => {
    const toRender = (
      <PortalContext.Provider value={{portalContainerName: undefined}}>
        <Portal>undefined-context-content</Portal>
      </PortalContext.Provider>
    )

    const {baseElement} = render(toRender)
    const generatedRoot = baseElement.querySelector('#__primerPortalRoot__')

    expect(generatedRoot).toBeInstanceOf(HTMLElement)
    expect(generatedRoot?.textContent.trim()).toEqual('undefined-context-content')
    expect(generatedRoot?.querySelector('[data-component="Portal"]')).toBeInstanceOf(HTMLElement)

    baseElement.innerHTML = ''
  })

  it('containerName prop overrides PortalContext portalContainerName', () => {
    // Create and register custom portal roots
    const contextPortalRoot = document.createElement('div')
    contextPortalRoot.id = 'contextPortal'
    document.body.appendChild(contextPortalRoot)
    registerPortalRoot(contextPortalRoot, 'contextPortal')

    const propPortalRoot = document.createElement('div')
    propPortalRoot.id = 'propPortal'
    document.body.appendChild(propPortalRoot)
    registerPortalRoot(propPortalRoot, 'propPortal')

    const toRender = (
      <PortalContext.Provider value={{portalContainerName: 'contextPortal'}}>
        <Portal containerName="propPortal">prop-overrides-context</Portal>
      </PortalContext.Provider>
    )

    render(toRender)

    // Should render in the portal specified by the prop, not the context
    expect(propPortalRoot.textContent.trim()).toEqual('prop-overrides-context')
    expect(contextPortalRoot.textContent.trim()).toEqual('')
    expect(propPortalRoot.querySelector('[data-component="Portal"]')).toBeInstanceOf(HTMLElement)

    // Cleanup
    document.body.removeChild(contextPortalRoot)
    document.body.removeChild(propPortalRoot)
  })
})
