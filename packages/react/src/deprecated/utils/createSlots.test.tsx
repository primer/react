import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import {describe, it, expect} from 'vitest'
import type React from 'react'
import createSlots from './create-slots'

// setup a component with slots
const {Slots, Slot} = createSlots(['One', 'Two', 'Three'])
type Props = {context?: {salutation: string}}

const ComponentWithSlots: React.FC<React.PropsWithChildren<Props>> = ({context, children}) => {
  return (
    <Slots context={context}>
      {slots => (
        <div>
          {slots.One}
          <span>
            {children} {slots.Two} {slots.Three}
          </span>
        </div>
      )}
    </Slots>
  )
}
const SlotItem1: React.FC<React.PropsWithChildren<unknown>> = ({children}) => <Slot name="One">{children}</Slot>
const SlotItem2: React.FC<React.PropsWithChildren<unknown>> = ({children}) => <Slot name="Two">{children}</Slot>
const SlotItem3: React.FC<React.PropsWithChildren<unknown>> = ({children}) => (
  <Slot name="Three">
    {(context: Props['context']) => (
      <>
        {context?.salutation} {children}
      </>
    )}
  </Slot>
)

describe('ComponentWithSlots', () => {
  it('renders all slots', async () => {
    const {container} = render(
      <ComponentWithSlots>
        <SlotItem1>first</SlotItem1>
        <SlotItem2>second</SlotItem2>
        free form
      </ComponentWithSlots>,
    )

    await expect.element(page.getByText('first', {exact: false})).toBeInTheDocument()
    const wrapper = container.firstElementChild
    const span = wrapper?.querySelector('span')
    expect(wrapper?.firstChild?.textContent).toBe('first')
    expect(span).toHaveTextContent('free form second')
  })

  it('renders without any slots', () => {
    const {container} = render(<ComponentWithSlots>free form</ComponentWithSlots>)
    const wrapper = container.firstElementChild
    const span = wrapper?.querySelector('span')
    expect(wrapper?.childNodes).toHaveLength(1)
    expect(span).toHaveTextContent('free form')
  })

  it('renders with just one slot', () => {
    const {container} = render(
      <ComponentWithSlots>
        <SlotItem1>first</SlotItem1>
        free form
      </ComponentWithSlots>,
    )
    const wrapper = container.firstElementChild
    const span = wrapper?.querySelector('span')
    expect(wrapper?.firstChild?.textContent).toBe('first')
    expect(span).toHaveTextContent('free form')
  })

  it('renders with context passed to children', () => {
    const {container} = render(
      <ComponentWithSlots context={{salutation: 'hi'}}>
        <SlotItem3>third</SlotItem3>
        free form
      </ComponentWithSlots>,
    )
    const span = container.querySelector('span')
    expect(span).toHaveTextContent('free form hi third')
  })
})
