import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import Caret from '../internal/components/Caret'
import type {CaretProps} from '../internal/components/Caret'

describe('Caret', () => {
  it('renders <svg>', () => {
    const {container} = render(<Caret />)
    expect(container.firstChild).toHaveProperty('tagName', 'svg')
  })

  it.each([
    {
      location: 'top',
      style: {bottom: '100%', left: '50%', marginLeft: '-8px'},
      transform: 'translate(8,16) rotate(180)',
    },
    {
      location: 'top-left',
      style: {bottom: '100%', left: '8px', marginLeft: ''},
      transform: 'translate(8,16) rotate(180)',
    },
    {
      location: 'top-right',
      style: {bottom: '100%', right: '8px', marginLeft: ''},
      transform: 'translate(8,16) rotate(180)',
    },
    {
      location: 'right',
      style: {left: '100%', top: '50%', marginTop: '-8px'},
      transform: 'translate(0,8) rotate(-90)',
    },
    {
      location: 'right-top',
      style: {left: '100%', top: '8px', marginTop: ''},
      transform: 'translate(0,8) rotate(-90)',
    },
    {
      location: 'right-bottom',
      style: {left: '100%', bottom: '8px', marginTop: ''},
      transform: 'translate(0,8) rotate(-90)',
    },
    {
      location: 'bottom',
      style: {top: '100%', left: '50%', marginLeft: '-8px'},
      transform: 'translate(8,0)',
    },
    {
      location: 'bottom-left',
      style: {top: '100%', left: '8px', marginLeft: ''},
      transform: 'translate(8,0)',
    },
    {
      location: 'bottom-right',
      style: {top: '100%', right: '8px', marginLeft: ''},
      transform: 'translate(8,0)',
    },
    {
      location: 'left',
      style: {right: '100%', top: '50%', marginTop: '-8px'},
      transform: 'translate(16,8) rotate(90)',
    },
    {
      location: 'left-top',
      style: {right: '100%', top: '8px', marginTop: ''},
      transform: 'translate(16,8) rotate(90)',
    },
    {
      location: 'left-bottom',
      style: {right: '100%', bottom: '8px', marginTop: ''},
      transform: 'translate(16,8) rotate(90)',
    },
  ] as const)('positions and rotates caret for location="$location"', ({location, style, transform}) => {
    const {container} = render(<Caret location={location as CaretProps['location']} />)
    const svg = container.firstChild as SVGSVGElement

    expect(svg).toHaveAttribute('role', 'presentation')
    expect(svg).toHaveAttribute('width', '16')
    expect(svg).toHaveAttribute('height', '16')
    for (const [prop, expected] of Object.entries(style)) {
      expect(svg.style[prop as keyof typeof style]).toBe(expected)
    }

    const group = svg.querySelector('g')
    expect(group).toHaveAttribute('transform', transform)
    expect(group?.querySelectorAll('path')).toHaveLength(2)
  })
})
