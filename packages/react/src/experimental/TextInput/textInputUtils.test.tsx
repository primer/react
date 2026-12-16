import type React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {
  getCustomActionState,
  getInitialValue,
  getInputLength,
  getIntrinsicTag,
  getLoadingSide,
  isLabelClick,
  isLabelable,
  isOtherControlClick,
} from './textInputUtils'

function mount(element: React.ReactElement) {
  return render(element).container
}

describe('getLoadingSide', () => {
  it('uses the requested side, or the leading side when a leading visual exists', () => {
    expect(getLoadingSide(false, 'leading', true)).toBeUndefined()
    expect(getLoadingSide(true, 'trailing', true)).toBe('trailing')
    expect(getLoadingSide(true, 'auto', true)).toBe('leading')
    expect(getLoadingSide(true, undefined, false)).toBe('trailing')
  })
})

describe('isOtherControlClick', () => {
  it('ignores clicks on other controls and outside the group', () => {
    const group = mount(
      <span>
        <input aria-label="Value" />
        <button type="button">x</button>
        <span>text</span>
      </span>,
    ).firstElementChild!
    const [input, button, text] = Array.from(group.children)
    expect(isOtherControlClick(text, group, input)).toBe(false)
    expect(isOtherControlClick(input, group, input)).toBe(false)
    expect(isOtherControlClick(button, group, input)).toBe(true)
    expect(isOtherControlClick(document.body, group, input)).toBe(true)
  })
})

describe('isLabelClick', () => {
  it('matches the FormControl label, except controls nested in it', () => {
    const container = mount(
      <label id="label" htmlFor="input">
        Name <button type="button">Help</button>
      </label>,
    )
    const label = container.querySelector('label')!
    expect(isLabelClick(label, 'label', 'input')).toBe(true)
    expect(isLabelClick(container.querySelector('button'), 'label', 'input')).toBe(false)
    expect(isLabelClick(label, 'other', 'input')).toBe(false)
  })
})

describe('getIntrinsicTag', () => {
  it('reads the render element type before `as`', () => {
    expect(getIntrinsicTag('input', undefined)).toBe('input')
    expect(getIntrinsicTag('input', <div />)).toBe('div')
    expect(getIntrinsicTag('input', () => null)).toBeUndefined()
    expect(getIntrinsicTag(() => null, undefined)).toBeUndefined()
  })

  it('treats only labelable tags as labelable', () => {
    expect(isLabelable('INPUT')).toBe(true)
    expect(isLabelable('div')).toBe(false)
    expect(isLabelable(undefined)).toBe(false)
  })
})

describe('getInputLength', () => {
  it('counts native values and editor text', () => {
    const input = document.createElement('input')
    input.value = 'abc'
    const editor = mount(
      <>
        <b>ab</b>cd
      </>,
    )
    expect(getInputLength(input)).toBe(3)
    expect(getInputLength(editor)).toBe(4)
    expect(getInputLength(null)).toBe(0)
  })
})

describe('getInitialValue', () => {
  it('lets Input props replace Root props and prefers value over defaultValue', () => {
    expect(getInitialValue({defaultValue: 'root'}, {defaultValue: 'input'})).toBe('input')
    expect(getInitialValue({value: 'root'}, {defaultValue: 'input'})).toBe('root')
    expect(getInitialValue({value: 'root'}, {value: undefined, defaultValue: 'input'})).toBe('input')
    expect(getInitialValue({defaultValue: 'root'}, undefined)).toBe('root')
  })

  it('lets the render element replace Input props', () => {
    expect(getInitialValue({defaultValue: 'root'}, {render: <input defaultValue="query" />})).toBe('query')
    expect(getInitialValue({}, {defaultValue: 'input', render: <input value={undefined} />})).toBe('input')
  })
})

describe('getCustomActionState', () => {
  const base = {as: 'button', hasIcon: true, children: undefined, label: 'Clear', disabled: false} as const

  it('uses the icon when the winning children are empty', () => {
    expect(getCustomActionState({...base, render: undefined}).iconOnly).toBe(true)
    expect(getCustomActionState({...base, render: undefined, children: 'Clear'}).iconOnly).toBe(false)
    expect(
      getCustomActionState({...base, render: <button type="button">{false}</button>, children: 'Clear'}).iconOnly,
    ).toBe(true)
    expect(getCustomActionState({...base, render: undefined, children: 0}).iconOnly).toBe(false)
    expect(getCustomActionState({...base, render: <button type="button" />, hasIcon: false}).iconOnly).toBe(false)
  })

  it('shows a tooltip unless the target names itself, renders a function, or is disabled', () => {
    expect(getCustomActionState({...base, render: undefined}).tooltip).toBe('Clear')
    expect(getCustomActionState({...base, render: <button type="button" aria-label="Copy" />}).tooltip).toBeUndefined()
    expect(getCustomActionState({...base, render: () => null}).tooltip).toBeUndefined()
    expect(getCustomActionState({...base, render: undefined, disabled: true}).tooltip).toBeUndefined()
  })

  it('reads disabled from the render element first', () => {
    const enabled = getCustomActionState({...base, render: <button type="button" disabled={false} />, disabled: true})
    expect(enabled.disabled).toBe(false)
    expect(enabled.tooltip).toBe('Clear')
    expect(getCustomActionState({...base, render: undefined, disabled: true}).disabled).toBe(true)
  })

  it('detects native buttons from the target', () => {
    expect(getCustomActionState({...base, render: undefined}).nativeButton).toBe(true)
    expect(getCustomActionState({...base, as: 'a', render: undefined}).nativeButton).toBe(false)
    expect(getCustomActionState({...base, render: <a href="/">Docs</a>}).nativeButton).toBe(false)
  })
})
