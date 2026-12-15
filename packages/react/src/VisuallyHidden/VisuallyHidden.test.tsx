import {render} from '@testing-library/react'
import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {VisuallyHidden} from '../VisuallyHidden'
import classes from './VisuallyHidden.module.css'
import {implementsClassName} from '../utils/testing'

describe('VisuallyHidden', () => {
  implementsClassName(VisuallyHidden, classes.VisuallyHidden)

  it('forwards the ref to the span element', () => {
    const ref = createRef<HTMLSpanElement>()
    const {container} = render(<VisuallyHidden ref={ref}>Hidden text</VisuallyHidden>)
    expect(ref.current).toBe(container.querySelector('span'))
  })
})
