import React from 'react'
import {render, fireEvent} from '@testing-library/react'
import {describe, it, expect, vi} from 'vitest'
import {ActionList} from '.'

describe('ActionList.Divider', () => {
  it('forwards attributes, handlers, and its ref to the list item', () => {
    const ref = React.createRef<HTMLLIElement>()
    const onClick = vi.fn()
    const {getByTestId} = render(
      <ActionList>
        <ActionList.Divider ref={ref} data-testid="divider" id="separator" onClick={onClick} />
      </ActionList>,
    )
    const divider = getByTestId('divider')
    expect(divider.tagName).toBe('LI')
    expect(divider.id).toBe('separator')
    expect(ref.current).toBe(divider)
    fireEvent.click(divider)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('keeps its decorative semantics', () => {
    const {container} = render(
      <ActionList>
        <ActionList.Divider aria-hidden={false} data-component="custom" />
      </ActionList>,
    )
    expect(container.querySelector('li')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('li')).toHaveAttribute('data-component', 'ActionList.Divider')
  })
})
