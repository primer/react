import {render} from '@testing-library/react'
import {describe, it, expect} from 'vitest'
import FormControl from '../FormControl'
import TextInput from '../../TextInput'

describe('FormControl label state', () => {
  it.each(['label', 'span', 'legend'] as const)('uses the control state for a %s label', as => {
    const {getByTestId, rerender} = render(
      <FormControl disabled required>
        <FormControl.Label as={as} disabled={false} required={false} data-testid="label">
          Name
        </FormControl.Label>
        <TextInput />
      </FormControl>,
    )
    expect(getByTestId('label')).toHaveAttribute('data-control-disabled')
    expect(getByTestId('label')).toHaveTextContent('*')
    rerender(
      <FormControl disabled={false} required={false}>
        <FormControl.Label as={as} disabled required data-testid="label">
          Name
        </FormControl.Label>
        <TextInput />
      </FormControl>,
    )
    expect(getByTestId('label')).not.toHaveAttribute('data-control-disabled')
    expect(getByTestId('label')).not.toHaveTextContent('*')
  })

  it('keeps explicit state when used without a FormControl', () => {
    const {getByTestId} = render(
      // eslint-disable-next-line primer-react/direct-slot-children
      <FormControl.Label disabled required data-testid="label">
        Name
      </FormControl.Label>,
    )
    expect(getByTestId('label')).toHaveAttribute('data-control-disabled')
    expect(getByTestId('label')).toHaveTextContent('*')
  })
})
