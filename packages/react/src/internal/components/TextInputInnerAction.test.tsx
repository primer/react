import {SearchIcon} from '@primer/octicons-react'
import {render} from '@testing-library/react'
import {afterEach, expect, it, vi} from 'vitest'
import TextInputInnerAction from './TextInputInnerAction'

afterEach(() => {
  vi.restoreAllMocks()
})

it('warns when an icon action has no accessible label', () => {
  const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

  render(<TextInputInnerAction icon={SearchIcon} />)

  expect(consoleSpy).toHaveBeenCalledWith(
    'Warning:',
    'Use the `aria-label` prop to provide an accessible label for assistive technology',
  )
})
