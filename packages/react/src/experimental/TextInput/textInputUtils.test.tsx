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

  it.each<[string, React.ReactNode, number]>([
    ['a break between text', ['a', <br key="br" />, 'b'], 3],
    ['two line elements', [<div key="a">a</div>, <div key="b">b</div>], 3],
    ['an empty placeholder line', [<br key="br" />], 0],
    ['a trailing placeholder break', ['a', <br key="br" />], 1],
    ['paragraphs', [<p key="a">a</p>, <p key="b">b</p>], 3],
    [
      'a hidden trailing break',
      [
        'abc',
        <span key="hidden" aria-hidden="true">
          <br />
        </span>,
      ],
      3,
    ],
    [
      'a hidden placeholder',
      [
        <div key="line">
          <span aria-hidden="true">Search</span>
          <br />
        </div>,
      ],
      0,
    ],
    [
      'an empty inline before a block',
      [
        <li key="a">
          <span contentEditable={false}>
            <input type="checkbox" aria-label="Done" />
          </span>
          <div>a</div>
        </li>,
        <li key="b">
          <span contentEditable={false}>
            <input type="checkbox" aria-label="Done" />
          </span>
          <div>b</div>
        </li>,
      ],
      3,
    ],
    [
      'a break inside formatting',
      [
        <p key="p">
          <strong>
            a<br />
          </strong>
          b
        </p>,
      ],
      3,
    ],
    [
      'adjacent lists',
      [
        <ul key="ul">
          <li>a</li>
        </ul>,
        <ol key="ol">
          <li>b</li>
        </ol>,
      ],
      3,
    ],
    [
      'an empty middle line',
      [
        <div key="a">a</div>,
        <div key="empty">
          <br />
        </div>,
        <div key="b">b</div>,
      ],
      4,
    ],
    [
      'a trailing empty line element',
      [
        <div key="a">a</div>,
        <div key="b">
          <br />
        </div>,
      ],
      2,
    ],
  ])('counts the line breaks a user sees with %s', (_case, content, length) => {
    const editor = mount(
      <div contentEditable suppressContentEditableWarning>
        {content}
      </div>,
    ).firstElementChild
    expect(getInputLength(editor instanceof HTMLElement ? editor : null)).toBe(length)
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
