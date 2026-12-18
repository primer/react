import {render} from '@testing-library/react'
import {expect, expectTypeOf, test, vi} from 'vitest'
import type React from 'react'
import {useSlots} from '../useSlots'
import {withExpectedConsoleWarning} from '../../utils/testing'

type TestComponentAProps = React.PropsWithChildren<{variant?: 'a' | 'b'}>

function TestComponentA(props: TestComponentAProps) {
  return <div {...props} />
}

TestComponentA.__SLOT__ = Symbol('TestComponentA')

function TestComponentB(props: React.PropsWithChildren<unknown>) {
  return <div {...props} />
}

// Test components with slot symbols
function TestComponentWithSlot(props: React.PropsWithChildren<unknown>) {
  return <div {...props} />
}

TestComponentWithSlot.__SLOT__ = Symbol('TestComponentWithSlot')

function TestComponentWithSlotVariant(props: TestComponentAProps) {
  return <div {...props} />
}

TestComponentWithSlotVariant.__SLOT__ = Symbol('TestComponentWithSlotVariant')

// Wrapper components that use the slot symbol from the original component
const WrappedTestComponentA = () => (
  <div>
    <TestComponentA>Wrapped A</TestComponentA>
  </div>
)

WrappedTestComponentA.__SLOT__ = TestComponentA.__SLOT__

const WrappedTestComponentWithSlot = () => (
  <div>
    <TestComponentWithSlot>Wrapped with slot</TestComponentWithSlot>
  </div>
)

WrappedTestComponentWithSlot.__SLOT__ = TestComponentWithSlot.__SLOT__

const WrappedTestComponentWithSlotVariant = (props: TestComponentAProps) => (
  <div>
    <TestComponentWithSlotVariant {...props}>Wrapped variant</TestComponentWithSlotVariant>
  </div>
)

WrappedTestComponentWithSlotVariant.__SLOT__ = TestComponentWithSlotVariant.__SLOT__

test('extracts elements based on config object', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [<TestComponentA key="a" />, <TestComponentB key="b" />, <div key="hello">Hello World</div>]
  const slotsConfig = {
    a: TestComponentA,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA />,
          "b": <TestComponentB />,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('handles empty config object', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [<TestComponentA key="a" />, <TestComponentB key="b" />, <div key="hello">Hello World</div>]
  const slotsConfig = {}

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {},
        [
          <TestComponentA />,
          <TestComponentB />,
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('handles empty children', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children: React.ReactNode = []
  const slotsConfig = {
    a: TestComponentA,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)
  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": undefined,
          "b": undefined,
        },
        [],
      ],
    ]
  `)
})

test('ignores nested slots', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentA key="a" />,
    <div key="b">
      <TestComponentB />
    </div>,
  ]
  const slotsConfig = {
    a: TestComponentA,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA />,
          "b": undefined,
        },
        [
          <div>
            <TestComponentB />
          </div>,
        ],
      ],
    ]
  `)
})

test('warns about duplicate slots', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const children = [<TestComponentA key="a1">A1</TestComponentA>, <TestComponentA key="a2">A2</TestComponentA>]
  const slotsConfig = {
    a: TestComponentA,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA>
            A1
          </TestComponentA>,
        },
        [],
      ],
    ]
  `)
  expect(warnSpy).toHaveBeenCalledTimes(1)
})

test('extracts elements based on condition in config object', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentA key="a" variant="a" />,
    <TestComponentA key="b" variant="b" />,
    <div key="hello">Hello World</div>,
  ]

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(
      useSlots(children, {
        a: [TestComponentA, (props: TestComponentAProps) => props.variant === 'a'],
        b: [TestComponentA, (props: TestComponentAProps) => props.variant === 'b'],
      }),
    )
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA
            variant="a"
          />,
          "b": <TestComponentA
            variant="b"
          />,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('extracts components using slot symbols', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentWithSlot key="slot">Slot content</TestComponentWithSlot>,
    <TestComponentB key="b">Regular B</TestComponentB>,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    slotComponent: TestComponentWithSlot,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "b": <TestComponentB>
            Regular B
          </TestComponentB>,
          "slotComponent": <TestComponentWithSlot>
            Slot content
          </TestComponentWithSlot>,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('extracts wrapped components using slot symbols', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <WrappedTestComponentWithSlot key="wrapped" />,
    <TestComponentB key="b">Regular B</TestComponentB>,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    slotComponent: TestComponentWithSlot,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "b": <TestComponentB>
            Regular B
          </TestComponentB>,
          "slotComponent": <WrappedTestComponentWithSlot />,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('extracts wrapped components with slot symbols and conditions', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <WrappedTestComponentWithSlotVariant key="variant-a" variant="a" />,
    <WrappedTestComponentWithSlotVariant key="variant-b" variant="b" />,
    <div key="hello">Hello World</div>,
  ]

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(
      useSlots(children, {
        variantA: [TestComponentWithSlotVariant, (props: TestComponentAProps) => props.variant === 'a'],
        variantB: [TestComponentWithSlotVariant, (props: TestComponentAProps) => props.variant === 'b'],
      }),
    )
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "variantA": <WrappedTestComponentWithSlotVariant
            variant="a"
          />,
          "variantB": <WrappedTestComponentWithSlotVariant
            variant="b"
          />,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('prefers direct component type match over slot symbol match', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentWithSlot key="direct">Direct component</TestComponentWithSlot>,
    <WrappedTestComponentWithSlot key="wrapped" />,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    slotComponent: TestComponentWithSlot,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  withExpectedConsoleWarning(() => {
    render(<TestComponent>{children}</TestComponent>)
  })

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "slotComponent": <TestComponentWithSlot>
            Direct component
          </TestComponentWithSlot>,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('handles components without slot symbols in mixed scenarios', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentA key="a">Component A</TestComponentA>,
    <WrappedTestComponentA key="wrapped" />,
    <TestComponentWithSlot key="slot">Slot component</TestComponentWithSlot>,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    a: TestComponentA,
    slotComponent: TestComponentWithSlot,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  withExpectedConsoleWarning(() => {
    render(<TestComponent>{children}</TestComponent>)
  })

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA>
            Component A
          </TestComponentA>,
          "slotComponent": <TestComponentWithSlot>
            Slot component
          </TestComponentWithSlot>,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('handles slot symbol matching with duplicate detection', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const warnSpy = vi
    .spyOn(console, 'warn')
    .mockClear()
    .mockImplementation(() => {})
  const children = [
    <TestComponentWithSlot key="first">First slot</TestComponentWithSlot>,
    <WrappedTestComponentWithSlot key="wrapped" />,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    slotComponent: TestComponentWithSlot,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "slotComponent": <TestComponentWithSlot>
            First slot
          </TestComponentWithSlot>,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
  expect(warnSpy).toHaveBeenCalledTimes(1)
  expect(warnSpy).toHaveBeenCalledWith(
    'Warning:',
    'Found duplicate "slotComponent" slot. Only the first will be rendered.',
  )
})

test('handles empty slot symbols gracefully', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []

  // Component without __SLOT__ property
  function ComponentWithoutSlot(props: React.PropsWithChildren<unknown>) {
    return <div {...props} />
  }

  const children = [
    <ComponentWithoutSlot key="no-slot">No slot</ComponentWithoutSlot>,
    <TestComponentWithSlot key="with-slot">With slot</TestComponentWithSlot>,
    <div key="hello">Hello World</div>,
  ]
  const slotsConfig = {
    slotComponent: TestComponentWithSlot,
    noSlot: ComponentWithoutSlot,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "noSlot": <ComponentWithoutSlot>
            No slot
          </ComponentWithoutSlot>,
          "slotComponent": <TestComponentWithSlot>
            With slot
          </TestComponentWithSlot>,
        },
        [
          <div>
            Hello World
          </div>,
        ],
      ],
    ]
  `)
})

test('children after all slots are filled go to rest', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentA key="a">Slot A</TestComponentA>,
    <div key="extra1">Extra 1</div>,
    <div key="extra2">Extra 2</div>,
    <span key="extra3">Extra 3</span>,
  ]
  const slotsConfig = {
    a: TestComponentA,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA>
            Slot A
          </TestComponentA>,
        },
        [
          <div>
            Extra 1
          </div>,
          <div>
            Extra 2
          </div>,
          <span>
            Extra 3
          </span>,
        ],
      ],
    ]
  `)
})

test('non-element children are placed in rest', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    'plain text',
    null,
    false,
    <TestComponentA key="a">Slot</TestComponentA>,
    0,
    <div key="div">Content</div>,
  ]
  const slotsConfig = {
    a: TestComponentA,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  const [slots, rest] = calls[0]
  expect(slots.a).toBeDefined()
  // Non-element children (strings, numbers, null, false) go to rest
  // React.Children.forEach converts false to null
  expect(rest).toMatchInlineSnapshot(`
    [
      "plain text",
      null,
      null,
      0,
      <div>
        Content
      </div>,
    ]
  `)
})

test('slots match regardless of child order', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <div key="text">Text content</div>,
    <TestComponentB key="b">B</TestComponentB>,
    <TestComponentA key="a">A</TestComponentA>,
  ]
  const slotsConfig = {
    a: TestComponentA,
    b: TestComponentB,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA>
            A
          </TestComponentA>,
          "b": <TestComponentB>
            B
          </TestComponentB>,
        },
        [
          <div>
            Text content
          </div>,
        ],
      ],
    ]
  `)
})

test('single slot config short-circuits after first match', () => {
  const calls: Array<ReturnType<typeof useSlots>> = []
  const children = [
    <TestComponentA key="a">Match</TestComponentA>,
    <div key="1">One</div>,
    <div key="2">Two</div>,
    <div key="3">Three</div>,
    <div key="4">Four</div>,
  ]
  const slotsConfig = {
    a: TestComponentA,
  }

  function TestComponent(_props: {children: React.ReactNode}) {
    calls.push(useSlots(children, slotsConfig))
    return null
  }

  render(<TestComponent>{children}</TestComponent>)

  expect(calls).toMatchInlineSnapshot(`
    [
      [
        {
          "a": <TestComponentA>
            Match
          </TestComponentA>,
        },
        [
          <div>
            One
          </div>,
          <div>
            Two
          </div>,
          <div>
            Three
          </div>,
          <div>
            Four
          </div>,
        ],
      ],
    ]
  `)
})

test('conditional slot matchers can return an element or an array', () => {
  function TestComponent({multiple}: {multiple: boolean}) {
    const [slots] = useSlots(<TestComponentA />, {
      a: multiple ? [TestComponentA, {multiple: true}] : [TestComponentA, () => true],
    })
    type SlotElement = React.ReactElement<TestComponentAProps, typeof TestComponentA>
    expectTypeOf(slots.a).toEqualTypeOf<SlotElement | SlotElement[] | undefined>()
    return null
  }

  render(<TestComponent multiple />)
})

test('multiple slots collect every match in order', () => {
  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const calls: Array<
    ReturnType<typeof useSlots<{a: [typeof TestComponentA, {multiple: true}]; b: typeof TestComponentB}>>
  > = []
  const children = [
    <TestComponentA key="a1">A1</TestComponentA>,
    <TestComponentB key="b">B</TestComponentB>,
    <WrappedTestComponentA key="a2" />,
    <div key="rest">Rest</div>,
  ]

  function TestComponent() {
    calls.push(useSlots(children, {a: [TestComponentA, {multiple: true}], b: TestComponentB}))
    return null
  }

  render(<TestComponent />)

  const [slots, rest] = calls[0]
  expect(slots.a?.map(child => child.type)).toEqual([TestComponentA, WrappedTestComponentA])
  expect(slots.b).toBe(children[1])
  expect(rest).toEqual([children[3]])
  expect(warnSpy).not.toHaveBeenCalled()
  warnSpy.mockRestore()
})

test('multiple slots render without key warnings', () => {
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

  function TestComponent({children}: React.PropsWithChildren) {
    const [slots] = useSlots(children, {a: [TestComponentA, {multiple: true}]})
    return <>{slots.a}</>
  }

  const {container} = render(
    <TestComponent>
      <TestComponentA>One</TestComponentA>
      {null}
      {false}
      <TestComponentA>Two</TestComponentA>
      {[<TestComponentA key="x">Three</TestComponentA>]}
      {[<TestComponentA key="x">Four</TestComponentA>]}
    </TestComponent>,
  )

  expect(container.textContent).toBe('OneTwoThreeFour')
  expect(errorSpy).not.toHaveBeenCalled()
  errorSpy.mockRestore()
})

test('multiple slots read iterator children once', () => {
  const calls: Array<ReturnType<typeof useSlots<{a: [typeof TestComponentA, {multiple: true}]}>>> = []

  const children = [<TestComponentA key="one" />, <div key="rest" />].values()

  function TestComponent() {
    calls.push(useSlots(children as unknown as React.ReactNode, {a: [TestComponentA, {multiple: true}]}))
    return null
  }

  render(<TestComponent />)

  const [slots, rest] = calls[0]
  expect(slots.a).toHaveLength(1)
  expect(rest).toHaveLength(1)
})

test('multiple slots return undefined until the first match', () => {
  const calls: Array<ReturnType<typeof useSlots<{a: [typeof TestComponentA, {multiple: true}]}>>> = []

  function TestComponent({children}: {children: React.ReactNode}) {
    calls.push(useSlots(children, {a: [TestComponentA, {multiple: true}]}))
    return null
  }

  const {rerender} = render(
    <TestComponent>
      <div />
    </TestComponent>,
  )

  expect(calls[0][0].a).toBeUndefined()
  rerender(
    <TestComponent>
      <TestComponentA />
    </TestComponent>,
  )
  expect(calls.at(-1)?.[0].a?.map(child => child.type)).toEqual([TestComponentA])
})
