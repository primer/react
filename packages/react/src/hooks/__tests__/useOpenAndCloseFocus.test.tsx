import {act, render} from '@testing-library/react'
import {createPortal} from 'react-dom'
import {page, userEvent} from 'vitest/browser'
import {describe, it, expect, vi} from 'vitest'
import {
  createRef,
  StrictMode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import Portal from '../../Portal'
import {useOpenAndCloseFocus, type UseOpenAndCloseFocusSettings} from '../../hooks/useOpenAndCloseFocus'

const Component = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLButtonElement>(null)
  const noButtonRef = useRef<HTMLButtonElement>(null)
  useOpenAndCloseFocus({containerRef, initialFocusRef: noButtonRef, returnFocusRef})
  return (
    <>
      <button type="button" ref={returnFocusRef}>
        trigger
      </button>
      <div ref={containerRef}>
        <button type="button">yes</button>
        <button ref={noButtonRef} type="button">
          no
        </button>
      </div>
    </>
  )
}

const ComponentTwo = () => {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  useOpenAndCloseFocus({containerRef, returnFocusRef: buttonRef})
  return (
    <>
      <button ref={buttonRef} type="button">
        button trigger
      </button>
      <div ref={containerRef}>
        <button type="button">yes</button>
        <button type="button">no</button>
      </div>
    </>
  )
}

const ComponentThree = () => {
  const [isOpen, setIsOpen] = useState(true)

  const containerRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLButtonElement>(null)
  const noButtonRef = useRef<HTMLButtonElement>(null)
  useOpenAndCloseFocus({containerRef, initialFocusRef: noButtonRef, returnFocusRef, preventFocusOnOpen: true})

  return (
    <>
      <button ref={returnFocusRef} type="button" onClick={() => setIsOpen(!isOpen)}>
        toggle
      </button>
      {isOpen && (
        <div ref={containerRef}>
          <button type="button">yes</button>
          <button ref={noButtonRef} type="button">
            no
          </button>
        </div>
      )}
    </>
  )
}

function FocusContainer({
  returnFocusRef,
  preventFocusOnClose,
}: Pick<UseOpenAndCloseFocusSettings, 'returnFocusRef' | 'preventFocusOnClose'>) {
  const containerRef = useRef<HTMLDivElement>(null)
  useOpenAndCloseFocus({containerRef, returnFocusRef, preventFocusOnClose})

  return (
    <div ref={containerRef}>
      <button type="button">first item</button>
      <button type="button">second item</button>
    </div>
  )
}

it('should focus initialFocusRef element passed into function', async () => {
  render(<Component />)
  await expect.element(page.getByRole('button', {name: 'no', exact: true})).toHaveFocus()
})

it('should focus first element when no initialFocusRef prop is passed', async () => {
  render(<ComponentTwo />)
  await expect.element(page.getByRole('button', {name: 'yes', exact: true})).toHaveFocus()
})

it('should not focus any element if preventFocusOnOpen prop is passed', async () => {
  render(<ComponentThree />)
  expect(document.activeElement).toEqual(document.body)
})

it('should focus returnFocusRef element when rendered', async () => {
  render(<ComponentThree />)
  const toggleButton = page.getByRole('button', {name: 'toggle', exact: true})

  // Close container, so containerRef and initialFocusRef elements are no longer rendered
  await userEvent.click(toggleButton)

  await expect.element(toggleButton).toHaveFocus()
})

describe('preventFocusOnClose', () => {
  it.each([undefined, false, true])('controls restoration when set to %s', async preventFocusOnClose => {
    const returnFocusRef = createRef<HTMLButtonElement>()
    const {rerender} = render(
      <>
        <button type="button" ref={returnFocusRef}>
          trigger
        </button>
        <FocusContainer returnFocusRef={returnFocusRef} preventFocusOnClose={preventFocusOnClose} />
      </>,
    )

    await expect.element(page.getByRole('button', {name: 'first item', exact: true})).toHaveFocus()

    rerender(
      <button type="button" ref={returnFocusRef}>
        trigger
      </button>,
    )

    if (preventFocusOnClose) {
      await expect.element(page.getByRole('button', {name: 'trigger', exact: true})).not.toHaveFocus()
    } else {
      await expect.element(page.getByRole('button', {name: 'trigger', exact: true})).toHaveFocus()
    }
  })

  it.each([false, true])('uses the updated setting %s without moving focus while open', async preventFocusOnClose => {
    const returnFocusRef = createRef<HTMLButtonElement>()
    const example = (preventFocus: boolean) => (
      <>
        <button type="button" ref={returnFocusRef}>
          trigger
        </button>
        <FocusContainer returnFocusRef={returnFocusRef} preventFocusOnClose={preventFocus} />
      </>
    )
    const {rerender} = render(example(!preventFocusOnClose))

    await userEvent.click(page.getByRole('button', {name: 'second item', exact: true}))
    rerender(example(preventFocusOnClose))
    await expect.element(page.getByRole('button', {name: 'second item', exact: true})).toHaveFocus()

    rerender(
      <button type="button" ref={returnFocusRef}>
        trigger
      </button>,
    )

    if (preventFocusOnClose) {
      await expect.element(page.getByRole('button', {name: 'trigger', exact: true})).not.toHaveFocus()
    } else {
      await expect.element(page.getByRole('button', {name: 'trigger', exact: true})).toHaveFocus()
    }
  })
})

it('focuses a connected initialFocusRef when the container ref is not attached', async () => {
  function Inner({returnFocusRef}: {returnFocusRef: RefObject<HTMLButtonElement | null>}) {
    const initialFocusRef = useRef<HTMLInputElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    useOpenAndCloseFocus({returnFocusRef, initialFocusRef, containerRef})
    return (
      <div>
        <input aria-label="Search" ref={initialFocusRef} />
      </div>
    )
  }
  function Opener() {
    const ref = useRef<HTMLButtonElement>(null)
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" ref={ref} onClick={() => setOpen(true)}>
          Open
        </button>
        {open ? <Inner returnFocusRef={ref} /> : null}
      </>
    )
  }
  render(<Opener />)
  await userEvent.click(page.getByRole('button', {name: 'Open'}))
  await expect.element(page.getByRole('textbox', {name: 'Search'})).toHaveFocus()
})

it('returns focus to an opener in another document whose ref clears on close', () => {
  const frame = document.createElement('iframe')
  document.body.appendChild(frame)
  const returnFocusRef = createRef<HTMLButtonElement>()
  function Panel() {
    const containerRef = useRef<HTMLDivElement>(null)
    useOpenAndCloseFocus({containerRef, returnFocusRef})
    return (
      <div ref={containerRef}>
        <button type="button">item</button>
      </div>
    )
  }
  const example = (open: boolean) => (
    <>
      {createPortal(
        <button type="button" ref={open ? returnFocusRef : undefined}>
          trigger
        </button>,
        frame.contentDocument!.body,
      )}
      {open ? <Panel /> : null}
    </>
  )
  try {
    const {rerender, unmount} = render(example(true))
    expect(page.getByRole('button', {name: 'item', exact: true}).element()).toHaveFocus()
    rerender(example(false))
    expect(frame.contentDocument!.activeElement).toBe(frame.contentDocument!.querySelector('button'))
    unmount()
  } finally {
    frame.remove()
  }
})

it('keeps focus inside when the initial focus target changes while open', () => {
  function Panel({target}: {target: 'first' | 'second'}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    const first = useRef<HTMLButtonElement>(null)
    const second = useRef<HTMLButtonElement>(null)
    useOpenAndCloseFocus({containerRef, returnFocusRef, initialFocusRef: target === 'first' ? first : second})
    return (
      <div ref={containerRef}>
        <button type="button" ref={first}>
          first
        </button>
        <button type="button" ref={second}>
          second
        </button>
      </div>
    )
  }
  const {rerender} = render(<Panel target="first" />)
  expect(page.getByRole('button', {name: 'first', exact: true}).element()).toHaveFocus()
  rerender(<Panel target="second" />)
  expect(page.getByRole('button', {name: 'first', exact: true}).element()).toHaveFocus()
})

it('moves focus from inside each time preventFocusOnOpen is lifted', () => {
  function Panel({prevent}: {prevent: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const target = useRef<HTMLButtonElement>(null)
    useOpenAndCloseFocus({
      containerRef,
      returnFocusRef: target,
      initialFocusRef: target,
      preventFocusOnOpen: prevent,
      preventFocusOnClose: true,
    })
    return (
      <div ref={containerRef}>
        <button type="button">Submit</button>
        <button type="button" ref={target}>
          Retry
        </button>
      </div>
    )
  }
  const {rerender} = render(<Panel prevent={false} />)
  const submit = page.getByRole('button', {name: 'Submit'}).element() as HTMLElement
  for (let i = 0; i < 2; i++) {
    act(() => submit.focus())
    rerender(<Panel prevent />)
    expect(submit).toHaveFocus()
    rerender(<Panel prevent={false} />)
    expect(page.getByRole('button', {name: 'Retry'}).element()).toHaveFocus()
  }
})

it.each([
  ['falls back to the first element when the initial target is disabled', true, 'First'],
  ['keeps the initial target in a shadow root the trigger shares', false, 'Second'],
] as const)('%s', (_, disabled, expected) => {
  function Panel({root}: {root: ShadowRoot}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const target = useRef<HTMLButtonElement>(null)
    const returnFocusRef = useRef({focus() {}} as HTMLElement)
    useOpenAndCloseFocus({containerRef, initialFocusRef: target, returnFocusRef})
    return createPortal(
      <div ref={containerRef}>
        <button type="button">First</button>
        <button type="button" ref={target} disabled={disabled}>
          Second
        </button>
      </div>,
      root,
    )
  }
  const host = document.createElement('div')
  const root = host.attachShadow({mode: 'open'})
  const trigger = root.appendChild(document.createElement('button'))
  document.body.appendChild(host)
  try {
    trigger.focus()
    const {unmount} = render(<Panel root={root} />)
    expect(root.activeElement).toHaveTextContent(expected)
    unmount()
  } finally {
    host.remove()
  }
})

function OpenPanel({child, initialFocusRef}: {child: ReactNode; initialFocusRef: RefObject<HTMLElement | null>}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLButtonElement>(null)
  useOpenAndCloseFocus({containerRef, returnFocusRef, initialFocusRef})
  return (
    <div ref={containerRef}>
      <button type="button">First</button>
      {child}
    </div>
  )
}

function FocusesItself() {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return <input ref={ref} aria-label="Self" />
}

it('leaves focus on a child that took it when the initial target is disabled', () => {
  const target = createRef<HTMLButtonElement>()
  render(
    <OpenPanel
      initialFocusRef={target}
      child={
        <>
          <button type="button" ref={target} disabled>
            Target
          </button>
          <FocusesItself />
        </>
      }
    />,
  )
  expect(page.getByRole('textbox', {name: 'Self'}).element()).toHaveFocus()
})

it('focuses the initial target over a child that focuses itself in strict mode', () => {
  const target = createRef<HTMLButtonElement>()
  render(
    <StrictMode>
      <OpenPanel
        initialFocusRef={target}
        child={
          <>
            <FocusesItself />
            <button type="button" ref={target}>
              Target
            </button>
          </>
        }
      />
    </StrictMode>,
  )
  expect(page.getByRole('button', {name: 'Target'}).element()).toHaveFocus()
})

it('calls focus on an initial target that is a custom handle', () => {
  const focus = vi.fn()
  render(<OpenPanel initialFocusRef={{current: {focus} as unknown as HTMLElement}} child={null} />)
  expect(focus).toHaveBeenCalledTimes(1)
  expect(page.getByRole('button', {name: 'First'}).element()).not.toHaveFocus()
})

it('returns focus to a custom handle whose ref clears before the overlay closes', () => {
  const focus = vi.fn()
  const returnFocusRef: {current: HTMLElement | null} = {current: {focus} as unknown as HTMLElement}
  function Panel() {
    const containerRef = useRef<HTMLDivElement>(null)
    useOpenAndCloseFocus({containerRef, returnFocusRef, preventFocusOnOpen: true})
    return <div ref={containerRef} />
  }
  const {unmount} = render(<Panel />)
  returnFocusRef.current = null
  unmount()
  expect(focus).toHaveBeenCalledTimes(1)
})

describe.each([
  ['client', false],
  ['strict mode', true],
])('return target inside the overlay (%s)', (_, strict) => {
  const wrapper = strict ? StrictMode : undefined

  function OverlayPane({
    returnFocusRef,
    children,
  }: {
    returnFocusRef: RefObject<HTMLElement | null>
    children: ReactNode
  }) {
    const containerRef = useRef<HTMLDivElement>(null)
    useOpenAndCloseFocus({containerRef, returnFocusRef})
    return createPortal(
      <div ref={containerRef}>
        <input aria-label="Filter" />
        {children}
      </div>,
      document.body,
    )
  }

  function Toggle({toggleRef}: {toggleRef: RefObject<HTMLButtonElement>}) {
    return (
      <button type="button" ref={toggleRef}>
        collapse
      </button>
    )
  }

  // Mounts the toggle in its own update, so the component that calls the hook doesn't render again.
  function LateToggle({toggleRef}: {toggleRef: RefObject<HTMLButtonElement>}) {
    const [loaded, setLoaded] = useState(false)
    if (loaded) return <Toggle toggleRef={toggleRef} />
    return (
      <button type="button" onClick={() => setLoaded(true)}>
        load
      </button>
    )
  }

  function HandleToggle({toggleRef}: {toggleRef: RefObject<HTMLButtonElement>}) {
    const buttonRef = useRef<HTMLButtonElement>(null)
    // No dependencies, so each render makes a new handle.
    useImperativeHandle(toggleRef, () => ({focus: () => buttonRef.current?.focus()}) as HTMLButtonElement)
    return <Toggle toggleRef={buttonRef} />
  }

  it.each([
    ['node', Toggle, Toggle],
    ['node that mounts late', LateToggle, Toggle],
    ['custom handle', HandleToggle, HandleToggle],
  ])('does not follow a %s that moves into the page', async (_kind, Inside, Docked) => {
    function Pane({docked}: {docked: boolean}) {
      const toggleRef = useRef<HTMLButtonElement>(null)
      if (docked) return <Docked toggleRef={toggleRef} />
      return (
        <OverlayPane returnFocusRef={toggleRef}>
          <Inside toggleRef={toggleRef} />
        </OverlayPane>
      )
    }

    const {rerender} = render(<Pane docked={false} />, {wrapper})
    if (Inside === LateToggle) await userEvent.click(page.getByRole('button', {name: 'load'}))
    await expect.element(page.getByRole('button', {name: 'collapse'})).toBeInTheDocument()

    rerender(<Pane docked />)
    expect(page.getByRole('button', {name: 'collapse'}).element()).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('does not follow a target that moves into the page from inside a Portal', () => {
    // Portal removes its element before the cleanups of the components inside it run.
    function PortalPane({toggleRef}: {toggleRef: RefObject<HTMLButtonElement>}) {
      const containerRef = useRef<HTMLDivElement>(null)
      useOpenAndCloseFocus({containerRef, returnFocusRef: toggleRef})
      return (
        <div ref={containerRef}>
          <Toggle toggleRef={toggleRef} />
        </div>
      )
    }
    function Pane({docked}: {docked: boolean}) {
      const toggleRef = useRef<HTMLButtonElement>(null)
      if (docked) return <Toggle toggleRef={toggleRef} />
      return (
        <Portal>
          <PortalPane toggleRef={toggleRef} />
        </Portal>
      )
    }

    const {rerender} = render(<Pane docked={false} />, {wrapper})
    expect(page.getByRole('button', {name: 'collapse'}).element()).toHaveFocus()
    rerender(<Pane docked />)
    expect(page.getByRole('button', {name: 'collapse'}).element()).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('does not focus a target that first mounts as the overlay closes', () => {
    function Pane({docked}: {docked: boolean}) {
      const toggleRef = useRef<HTMLButtonElement>(null)
      if (docked) return <Toggle toggleRef={toggleRef} />
      return <OverlayPane returnFocusRef={toggleRef}>Loading</OverlayPane>
    }

    const {rerender} = render(<Pane docked={false} />, {wrapper})
    expect(page.getByRole('textbox', {name: 'Filter'}).element()).toHaveFocus()
    rerender(<Pane docked />)
    expect(page.getByRole('button', {name: 'collapse'}).element()).toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('returns focus to a target in a container that stays on the page', () => {
    function Editor({
      containerRef,
      returnFocusRef,
    }: {
      containerRef: RefObject<HTMLElement | null>
      returnFocusRef: RefObject<HTMLElement | null>
    }) {
      const inputRef = useRef<HTMLInputElement>(null)
      useOpenAndCloseFocus({containerRef, returnFocusRef, initialFocusRef: inputRef})
      return <input aria-label="Name" ref={inputRef} />
    }
    function Row({editing}: {editing: boolean}) {
      const containerRef = useRef<HTMLDivElement>(null)
      const editRef = useRef<HTMLButtonElement>(null)
      return (
        <div ref={containerRef}>
          <button type="button" ref={editRef}>
            Edit
          </button>
          {editing ? <Editor containerRef={containerRef} returnFocusRef={editRef} /> : null}
        </div>
      )
    }

    const {rerender} = render(<Row editing={false} />, {wrapper})
    rerender(<Row editing />)
    expect(page.getByRole('textbox', {name: 'Name'}).element()).toHaveFocus()
    rerender(<Row editing={false} />)
    expect(page.getByRole('button', {name: 'Edit'}).element()).toHaveFocus()
  })

  it('returns focus to a custom handle outside the overlay that is remade as it closes', () => {
    function App({open}: {open: boolean}) {
      const toggleRef = useRef<HTMLButtonElement>(null)
      return (
        <>
          <HandleToggle toggleRef={toggleRef} />
          {/* Nested, so the handle's ref clears before the overlay's cleanups run. */}
          <section>{open ? <OverlayPane returnFocusRef={toggleRef}>{null}</OverlayPane> : null}</section>
        </>
      )
    }
    const {rerender} = render(<App open />, {wrapper})
    expect(page.getByRole('textbox', {name: 'Filter'}).element()).toHaveFocus()
    rerender(<App open={false} />)
    expect(page.getByRole('button', {name: 'collapse'}).element()).toHaveFocus()
  })
})

it('keeps focus inside a shadow root when the initial focus target changes while open', () => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = host.attachShadow({mode: 'open'})
  const mount = document.createElement('div')
  root.append(mount)
  function Panel({target}: {target: 'first' | 'second'}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    const firstRef = useRef<HTMLButtonElement>(null)
    const secondRef = useRef<HTMLButtonElement>(null)
    useOpenAndCloseFocus({containerRef, returnFocusRef, initialFocusRef: target === 'first' ? firstRef : secondRef})
    return (
      <div ref={containerRef}>
        <button type="button" ref={firstRef}>
          First
        </button>
        <button type="button" ref={secondRef}>
          Second
        </button>
      </div>
    )
  }

  const {rerender, unmount} = render(<Panel target="first" />, {container: mount})
  try {
    expect(root.activeElement?.textContent).toBe('First')
    rerender(<Panel target="second" />)
    expect(root.activeElement?.textContent).toBe('First')
  } finally {
    unmount()
    host.remove()
  }
})
