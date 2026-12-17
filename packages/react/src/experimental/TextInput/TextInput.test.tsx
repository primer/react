import React from 'react'
import {render, act} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {SearchIcon} from '@primer/octicons-react'
import {FormControl, asSlot} from '../../index'
import {TextInput} from '../index'
import LegacyTextInput, {type TextInputProps} from '../../TextInput/TextInput'
import {implementsClassName} from '../../utils/testing'
import {Tooltip} from '../../TooltipV2'

function normalizedDOM(container: HTMLElement) {
  const clone = container.cloneNode(true)
  if (!(clone instanceof HTMLElement)) throw new Error('Expected an element')
  for (const element of clone.querySelectorAll('*')) {
    const attributes = Array.from(element.attributes).sort((a, b) => a.name.localeCompare(b.name))
    for (const attribute of attributes) element.removeAttribute(attribute.name)
    for (const attribute of attributes) element.setAttribute(attribute.name, attribute.value)
  }
  let html = clone.innerHTML.replace(/animation-delay: -?[\d.]+ms;/g, 'animation-delay: 0ms;')
  for (const [index, element] of Array.from(container.querySelectorAll('[id]')).entries()) {
    html = html.replaceAll(element.id, `generated-${index}`)
  }
  return html
}

describe('experimental TextInput', () => {
  implementsClassName(TextInput)

  it.each<TextInputProps>([
    {},
    {required: true, disabled: true, size: 'small', contrast: true, block: true, monospace: true},
    {leadingVisual: <SearchIcon />, trailingVisual: 'Hint', loading: false},
    {leadingVisual: 0, trailingVisual: false, loading: true, loaderPosition: 'leading'},
    {loading: true, loaderText: 'Loading results', loaderPosition: 'trailing'},
    {characterLimit: 3, defaultValue: 'long', validationStatus: 'success'},
    {characterLimit: 0},
    {trailingAction: <LegacyTextInput.Action aria-label="Search" icon={SearchIcon} />},
  ])('preserves configured DOM for %j', props => {
    const legacy = render(<LegacyTextInput {...props} />)
    const expected = normalizedDOM(legacy.container)
    legacy.unmount()
    const next = render(<TextInput {...props} />)
    expect(normalizedDOM(next.container)).toBe(expected)
  })

  it('connects asSlot-wrapped parts to FormControl and tracks the visual description', async () => {
    const Visual = asSlot(function Visual() {
      return <TextInput.TrailingVisual render={<span id="matches" />}>3 matches</TextInput.TrailingVisual>
    }, TextInput.TrailingVisual)
    function Example({showVisual}: {showVisual: boolean}) {
      return (
        <FormControl id="query" required>
          <FormControl.Label>Query</FormControl.Label>
          <TextInput.Root aria-describedby="hint">
            <TextInput.InputGroup>
              <TextInput.Input
                id="local"
                aria-describedby="extra"
                render={<input id="target" aria-describedby="target-hint" />}
              />
              {showVisual && <Visual />}
            </TextInput.InputGroup>
          </TextInput.Root>
          <FormControl.Caption>Search all files</FormControl.Caption>
          <FormControl.Validation variant="error">Try again</FormControl.Validation>
        </FormControl>
      )
    }
    const {rerender} = render(<Example showVisual />)
    const input = page.getByRole('textbox', {name: 'Query', exact: false})
    await expect.element(input).not.toHaveAttribute('aria-labelledby')
    expect(document.querySelector('label')?.htmlFor).toBe(input.element().id)
    await expect.element(input).toHaveAttribute('aria-required', 'true')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    await expect.element(input).toHaveAccessibleDescription(/3 matches/)
    expect(document.querySelector('[data-component="TextInput.TrailingVisual"]')?.id).toBe('matches')
    const ids = input.element().getAttribute('aria-describedby')!.split(' ')
    expect(ids).toEqual(expect.arrayContaining(['hint', 'extra', 'target-hint']))
    await expect.element(input).toHaveAccessibleDescription(/Search all files/)
    await expect.element(input).toHaveAccessibleDescription(/Try again/)
    rerender(<Example showVisual={false} />)
    await expect.element(input).not.toHaveAccessibleDescription(/3 matches/)
  })

  it('focuses a custom editor that mounts its node after the first render', async () => {
    const LateEditor = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & {ready: boolean}>(
      function LateEditor({ready, ...props}, ref) {
        return ready ? <div {...props} ref={ref} role="textbox" contentEditable suppressContentEditableWarning /> : null
      },
    )
    function Example({ready}: {ready: boolean}) {
      return (
        <FormControl>
          <FormControl.Label>Late editor</FormControl.Label>
          <TextInput.Root>
            <TextInput.InputGroup>
              <TextInput.Input render={({type: _type, ...props}) => <LateEditor {...props} ready={ready} />} />
            </TextInput.InputGroup>
          </TextInput.Root>
        </FormControl>
      )
    }
    const {rerender} = render(<Example ready={false} />)
    rerender(<Example ready />)
    const input = page.getByRole('textbox', {name: 'Late editor'})
    await userEvent.click(page.getByText('Late editor', {exact: true}))
    await expect.element(input).toHaveFocus()
  })

  it('disables editing in an intrinsic custom editor', async () => {
    render(
      <TextInput.Root disabled>
        <TextInput.Input render={<div role="textbox" aria-label="Editor" contentEditable />} />
      </TextInput.Root>,
    )
    const editor = page.getByRole('textbox', {name: 'Editor'})
    await expect.element(editor).toHaveAttribute('aria-disabled', 'true')
    await expect.element(editor).toHaveAttribute('contenteditable', 'false')
  })

  it('tracks a custom editor through a non-DOM ref adapter', async () => {
    type EditorHandle = {view: {contentDOM: HTMLDivElement}}
    const Editor = React.forwardRef<EditorHandle, {contentAttributes: React.HTMLAttributes<HTMLDivElement>}>(
      function Editor({contentAttributes}, ref) {
        const contentRef = React.useRef<HTMLDivElement>(null)
        React.useImperativeHandle(ref, () => ({view: {contentDOM: contentRef.current!}}))
        return (
          <div>
            <div {...contentAttributes} ref={contentRef} contentEditable role="textbox" suppressContentEditableWarning>
              Query
            </div>
          </div>
        )
      },
    )
    let editorElement: HTMLDivElement | null = null
    const {container} = render(
      <FormControl required>
        <FormControl.Label>Editor</FormControl.Label>
        <TextInput.Root validationStatus="error" aria-describedby="help">
          <TextInput.InputGroup>
            <TextInput.Input
              render={({ref, type: _type, ...props}) => (
                <Editor
                  contentAttributes={props}
                  ref={handle => {
                    const element = handle?.view.contentDOM ?? null
                    editorElement = element
                    if (typeof ref === 'function') ref(element)
                  }}
                />
              )}
            />
            <TextInput.TrailingAction aria-label="Search" icon={SearchIcon} />
          </TextInput.InputGroup>
          <p id="help">Enter a query</p>
        </TextInput.Root>
      </FormControl>,
      {wrapper: ({children}) => <div tabIndex={-1}>{children}</div>},
    )
    const group = container.querySelector<HTMLElement>('[data-component="TextInput.InputGroup"]')!
    const input = page.getByRole('textbox', {name: /Editor/})
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    await expect.element(input).toHaveAttribute('aria-describedby', 'help')
    await expect.element(input).toHaveAttribute('aria-required', 'true')
    await userEvent.click(page.getByText('Editor', {exact: true}))
    expect(input.element()).toHaveFocus()
    await expect.element(group).toHaveAttribute('data-focused', 'true')
    expect(input.element()).toBe(editorElement)
    await userEvent.tab()
    await expect.element(page.getByRole('button', {name: 'Search'})).toHaveFocus()
    await expect.element(group).not.toHaveAttribute('data-focused')
    act(() => {
      group.click()
    })
    expect(input.element()).toHaveFocus()
  })

  it('keeps focus on other fields inside the input group', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input
            render={props => (
              <div>
                <div {...props} role="textbox" aria-label="Editor" contentEditable suppressContentEditableWarning />
                <input aria-label="Find" />
              </div>
            )}
          />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await userEvent.click(page.getByRole('textbox', {name: 'Find'}))
    await expect.element(page.getByRole('textbox', {name: 'Find'})).toHaveFocus()
  })

  it('clears the focus ring when a focused input is replaced', async () => {
    function Example() {
      const [multiline, setMultiline] = React.useState(false)
      return (
        <TextInput.Root>
          <TextInput.InputGroup>
            <TextInput.Input
              as={multiline ? 'textarea' : 'input'}
              aria-label="Query"
              onKeyDown={event => {
                if (event.key === 'Enter') setMultiline(true)
              }}
            />
          </TextInput.InputGroup>
        </TextInput.Root>
      )
    }
    const {container} = render(<Example />)
    const input = page.getByRole('textbox', {name: 'Query'})
    const group = container.querySelector<HTMLElement>('[data-component="TextInput.InputGroup"]')
    await userEvent.click(input)
    await expect.element(group).toHaveAttribute('data-focused', 'true')
    await userEvent.keyboard('{Enter}')
    expect(input.element()).toBeInstanceOf(HTMLTextAreaElement)
    await expect.element(group).not.toHaveAttribute('data-focused')
  })

  it.each([false, true])('blocks a disabled link action with a render element: %s', async useRender => {
    const onClick = vi.fn()
    const onTargetClick = vi.fn()
    render(
      <TextInput.Root disabled>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Query" />
          {useRender ? (
            <TextInput.TrailingAction
              onClick={onClick}
              render={
                <a href="#disabled-action-test" onClick={onTargetClick}>
                  Next
                </a>
              }
            />
          ) : (
            <TextInput.TrailingAction as="a" href="#disabled-action-test" onClick={onClick}>
              Next
            </TextInput.TrailingAction>
          )}
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    const link = page.getByRole('link', {name: 'Next'})
    const click = new MouseEvent('click', {bubbles: true, cancelable: true})
    act(() => {
      link.element().dispatchEvent(click)
    })
    expect(click.defaultPrevented).toBe(true)
    expect(onClick).not.toHaveBeenCalled()
    expect(onTargetClick).not.toHaveBeenCalled()
    await expect.element(link).toHaveAttribute('aria-disabled', 'true')
  })

  it.each([
    {partLabel: {'aria-label': 'Custom'}, targetLabel: {}},
    {partLabel: {'aria-labelledby': 'custom-label'}, targetLabel: {}},
    {partLabel: {}, targetLabel: {'aria-label': 'Custom'}},
    {partLabel: {}, targetLabel: {'aria-labelledby': 'custom-label'}},
  ] satisfies Array<{partLabel: React.AriaAttributes; targetLabel: React.AriaAttributes}>)(
    'preserves consumer names for custom controls: %j',
    async ({partLabel, targetLabel}) => {
      render(
        <FormControl>
          <FormControl.Label>Form label</FormControl.Label>
          <TextInput.Root>
            <TextInput.InputGroup>
              <TextInput.Input {...partLabel} render={<div role="textbox" {...targetLabel} />} />
            </TextInput.InputGroup>
          </TextInput.Root>
          <span id="custom-label">Custom</span>
        </FormControl>,
      )
      const input = page.getByRole('textbox', {name: 'Custom', exact: true})
      await expect.element(input).toBeInTheDocument()
      expect(input.element().getAttribute('aria-labelledby')).toBe(
        partLabel['aria-labelledby'] ?? targetLabel['aria-labelledby'] ?? null,
      )
    },
  )

  it('does not add a FormControl label reference outside FormControl', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input render={<div role="textbox" aria-label="Editor" />} />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await expect.element(page.getByRole('textbox', {name: 'Editor'})).not.toHaveAttribute('aria-labelledby')
  })
  it('preserves a Fragment-returning action target, tooltip, announcement and ref', async () => {
    const ref = React.createRef<HTMLButtonElement>()
    const CopyButton = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>(
      function CopyButton(props, forwardedRef) {
        const [copied, setCopied] = React.useState(false)
        return (
          <>
            <Tooltip text="Copy value">
              <button type="button" {...props} ref={forwardedRef} onClick={() => setCopied(true)}>
                Copy
              </button>
            </Tooltip>
            <span role="status">{copied ? 'Copied' : ''}</span>
          </>
        )
      },
    )
    const {container} = render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Value" />
          <TextInput.TrailingAction ref={ref} aria-label="Copy value" render={<CopyButton aria-label="Copy" />} />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    const button = page.getByRole('button', {name: 'Copy', exact: true})
    expect(button.element()).toBe(ref.current)
    expect(container.querySelectorAll('button')).toHaveLength(1)
    expect(container.querySelectorAll('[role="tooltip"]')).toHaveLength(1)
    await userEvent.click(button)
    await expect.element(page.getByRole('status')).toHaveTextContent('Copied')
  })

  it('focuses the input when a visual inside a focusable group is clicked', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup tabIndex={-1}>
          <TextInput.LeadingVisual>Filter</TextInput.LeadingVisual>
          <TextInput.Input aria-label="Value" />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await userEvent.click(page.getByText('Filter'))
    await expect.element(page.getByRole('textbox', {name: 'Value'})).toHaveFocus()
  })

  it('does not pass the group selector to component render targets', () => {
    const received = vi.fn()
    const Group = React.forwardRef<
      HTMLSpanElement,
      React.HTMLAttributes<HTMLSpanElement> & {'data-component'?: string}
    >(function Group(props, ref) {
      received(props['data-component'])
      return <span {...props} ref={ref} data-component="Group" />
    })
    render(
      <TextInput.Root>
        <TextInput.InputGroup render={<Group />}>
          <TextInput.Input aria-label="Value" />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    expect(received).toHaveBeenLastCalledWith(undefined)
  })

  it('keeps the loading announcement from becoming the last child of the group', () => {
    const {container} = render(
      <TextInput.Root loading>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Value" />
          <TextInput.TrailingVisual>Status</TextInput.TrailingVisual>
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    const group = container.querySelector('[data-component="TextInput.InputGroup"]')!
    expect(group.lastElementChild).toHaveAttribute('data-component', 'TextInput.TrailingVisual')
  })

  it('renders a standalone trailing spinner before the trailing actions', () => {
    const {container} = render(
      <TextInput.Root loading>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Search" />
          <TextInput.TrailingAction icon={SearchIcon} aria-label="Search" />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    const group = container.querySelector('[data-component="TextInput.InputGroup"]')!
    const spinner = group.querySelector('[data-component="Spinner"]')!
    const action = group.querySelector('[data-component="TextInput.Action"]')!
    expect(spinner.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(group.lastElementChild).toBe(action)
  })

  it('displays zero in the trailing visual referenced by the input', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Find" />
          <TextInput.TrailingVisual id="zero-matches">{0}</TextInput.TrailingVisual>
        </TextInput.InputGroup>
      </TextInput.Root>,
    )

    await expect.element(page.getByText('0', {exact: true})).toBeVisible()
    const input = page.getByRole('textbox', {name: 'Find'})
    await expect.element(input).toHaveAccessibleDescription('0')
  })

  it('shows the spinner when a trailing visual render element supplies its own children', async () => {
    function Example({loading}: {loading: boolean}) {
      return (
        <TextInput.Root loading={loading}>
          <TextInput.InputGroup>
            <TextInput.Input aria-label="Find" />
            <TextInput.TrailingVisual render={<span id="match-count">3 of 12</span>} />
          </TextInput.InputGroup>
        </TextInput.Root>
      )
    }

    const {container, rerender} = render(<Example loading={false} />)
    const count = page.getByText('3 of 12', {exact: true})
    await expect.element(count).toBeVisible()

    rerender(<Example loading />)
    expect(container.querySelector('#match-count [data-component="Spinner"] svg')).toBeVisible()
    await expect.element(count).not.toBeVisible()

    rerender(<Example loading={false} />)
    await expect.element(count).toBeVisible()
  })

  it('renders custom actions with text as text buttons and falls back to the icon when children are empty', () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Value" />
          <TextInput.TrailingAction as="button" icon={SearchIcon}>
            Search files
          </TextInput.TrailingAction>
          <TextInput.TrailingAction as="button" icon={SearchIcon} aria-label="Search">
            {false}
          </TextInput.TrailingAction>
          <TextInput.TrailingAction icon={SearchIcon} render={<button type="button">Open docs</button>} />
          <TextInput.TrailingAction
            icon={SearchIcon}
            aria-label="Clear"
            render={<button type="button">{false}</button>}
          />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    expect(page.getByRole('button', {name: 'Clear'}).element().querySelector('svg')).not.toBeNull()
    for (const name of ['Search files', 'Open docs']) {
      const textAction = page.getByRole('button', {name}).element()
      expect(textAction.getBoundingClientRect().width).toBeGreaterThan(textAction.getBoundingClientRect().height)
    }
    expect(page.getByRole('button', {name: 'Search', exact: true}).element().querySelector('svg')).not.toBeNull()
  })

  it.each(['vertical', 'horizontal'] as const)('uses explicit FormControl flags before Root in %s layout', layout => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <FormControl layout={layout} disabled={false} required>
        <FormControl.Label>Query</FormControl.Label>
        <TextInput.Root disabled required={false} aria-describedby="hint">
          <TextInput.InputGroup>
            <TextInput.Input />
          </TextInput.InputGroup>
        </TextInput.Root>
        <FormControl.Caption>Search all files</FormControl.Caption>
        <FormControl.Validation variant="error">Try again</FormControl.Validation>
        <span id="hint">Use filters</span>
      </FormControl>,
    )
    const input = page.getByRole('textbox').element()
    expect(input).toBeEnabled()
    expect(input).toBeRequired()
    expect(input).toHaveAccessibleDescription('Try again Search all files Use filters')
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('FormControl overrides disabled'))
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('FormControl overrides required'))
    warn.mockRestore()
  })

  it('ignores conflicting Input flags when Root sets them', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <TextInput.Root disabled required={false}>
        <TextInput.Input aria-label="Query" disabled={false} required render={<input required />} />
      </TextInput.Root>,
    )
    const input = page.getByRole('textbox').element()
    expect(input).toBeDisabled()
    expect(input).not.toBeRequired()
    expect(input).toHaveAttribute('aria-required', 'false')
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('TextInput.Input ignores disabled'))
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('TextInput.Input ignores required'))
    warn.mockRestore()
  })

  it('inherits disabled from Root unless an action explicitly opts out', async () => {
    const onClick = vi.fn()
    render(
      <TextInput.Root disabled required>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Value" />
          <TextInput.TrailingAction disabled={undefined}>Clear</TextInput.TrailingAction>
          <TextInput.TrailingAction
            render={
              <button type="button" disabled={undefined}>
                Edit
              </button>
            }
          />
          <TextInput.TrailingAction as="button" disabled={false} onClick={onClick}>
            Copy
          </TextInput.TrailingAction>
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await expect.element(page.getByRole('textbox')).toHaveAttribute('aria-required', 'true')
    await expect.element(page.getByRole('button', {name: 'Clear'})).toBeDisabled()
    await expect.element(page.getByRole('button', {name: 'Edit'})).toBeDisabled()
    await userEvent.click(page.getByRole('button', {name: 'Copy'}))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('labels a custom action with its tooltip without repeating the name as a description', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Value" />
          <TextInput.TrailingAction as="button" icon={SearchIcon} aria-label="Clear" />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    const button = page.getByRole('button', {name: 'Clear', exact: true})
    await expect.element(button).toBeInTheDocument()
    await expect.element(button).not.toHaveAccessibleDescription('Clear')
  })

  it('counts an uncontrolled Input after edits, reset, and element replacement', async () => {
    function Example({multiline = false, form = 'original-form'}) {
      return (
        <>
          <form id="original-form">
            <button type="reset">Reset</button>
          </form>
          <form id="other-form">
            <button type="reset">Reset other form</button>
          </form>
          <TextInput.Root characterLimit={3}>
            <TextInput.InputGroup>
              <TextInput.Input
                as={multiline ? 'textarea' : 'input'}
                aria-label="Query"
                defaultValue={multiline ? 'q' : 'query'}
                form={form}
              />
            </TextInput.InputGroup>
            <TextInput.CharacterCounter />
          </TextInput.Root>
        </>
      )
    }
    const {container, rerender} = render(<Example />)
    const counter = container.querySelector<HTMLElement>('[data-component="TextInput.CharacterCounter"]')
    const input = page.getByRole('textbox', {name: 'Query'})
    await expect.element(counter).toHaveTextContent('2 characters over')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    await userEvent.fill(input, 'q')
    await expect.element(counter).toHaveTextContent('2 characters remaining')
    await expect.element(input).not.toHaveAttribute('aria-invalid')
    await userEvent.click(page.getByRole('button', {name: 'Reset'}))
    await expect.element(counter).toHaveTextContent('2 characters over')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    rerender(<Example multiline />)
    await expect.element(counter).toHaveTextContent('2 characters remaining')
    await expect.element(input).not.toHaveAttribute('aria-invalid')
    await userEvent.fill(input, 'query')
    await expect.element(counter).toHaveTextContent('2 characters over')
    rerender(<Example multiline form="other-form" />)
    await userEvent.click(page.getByRole('button', {name: 'Reset other form'}))
    await expect.element(counter).toHaveTextContent('2 characters remaining')
  })

  it.each([
    ['Input', {value: 'q', onChange: () => {}}],
    ['its render element', {render: <input value="q" onChange={() => {}} />}],
    ['a custom editor', {render: <div role="textbox" contentEditable suppressContentEditableWarning />}],
  ])('warns once when %s has no characterCount', async (_owner, inputProps) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const {rerender} = render(
      <TextInput.Root characterLimit={3}>
        <TextInput.Input aria-label="Query" {...inputProps} />
      </TextInput.Root>,
    )
    rerender(
      <TextInput.Root characterLimit={3}>
        <TextInput.Input aria-label="Query" {...inputProps} />
      </TextInput.Root>,
    )
    await expect.poll(() => warn.mock.calls.length).toBe(1)
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('needs `characterCount`'))
    rerender(
      <TextInput.Root characterLimit={3} characterCount={1}>
        <TextInput.Input aria-label="Query" {...inputProps} />
      </TextInput.Root>,
    )
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('uses characterCount for the counter and validation until the override is removed', async () => {
    function Example({count}: {count?: number}) {
      return (
        <TextInput.Root characterLimit={3} characterCount={count}>
          <TextInput.InputGroup>
            <TextInput.Input aria-label="Query" />
          </TextInput.InputGroup>
          <TextInput.CharacterCounter />
        </TextInput.Root>
      )
    }
    const {container, rerender} = render(<Example count={0} />)
    const input = page.getByRole('textbox')
    const counter = container.querySelector<HTMLElement>('[data-component="TextInput.CharacterCounter"]')
    await userEvent.fill(input, 'query')
    await expect.element(counter).toHaveTextContent('3 characters remaining')
    await expect.element(input).not.toHaveAttribute('aria-invalid')
    rerender(<Example count={4} />)
    await expect.element(counter).toHaveTextContent('1 character over')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    rerender(<Example />)
    await expect.element(counter).toHaveTextContent('2 characters over')
  })

  it('counts the value normalized by a composed input handler', async () => {
    const {container} = render(
      <TextInput.Root characterLimit={3}>
        <TextInput.InputGroup>
          <TextInput.Input
            aria-label="Query"
            onInput={event => {
              event.currentTarget.value = event.currentTarget.value.slice(0, 3)
            }}
          />
        </TextInput.InputGroup>
        <TextInput.CharacterCounter />
      </TextInput.Root>,
    )
    const input = page.getByRole('textbox', {name: 'Query'})
    await userEvent.fill(input, 'abcdef')
    await expect.element(input).toHaveValue('abc')
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="TextInput.CharacterCounter"]'))
      .toHaveTextContent('0 characters remaining')
    await expect.element(input).not.toHaveAttribute('aria-invalid')
  })

  it('derives counter validation and describes only a mounted counter', async () => {
    const {rerender, container} = render(
      <TextInput.Root characterLimit={3}>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Query" />
        </TextInput.InputGroup>
        <TextInput.CharacterCounter />
      </TextInput.Root>,
    )
    const input = page.getByRole('textbox', {name: 'Query'})
    await userEvent.fill(input, 'query')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="TextInput.CharacterCounter"]'))
      .toHaveTextContent('2 characters over')
    rerender(
      <TextInput.Root characterLimit={3}>
        <TextInput.InputGroup>
          <TextInput.Input aria-label="Query" />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await expect.element(input).not.toHaveAttribute('aria-describedby')
  })

  it('re-renders only the counted parts while typing under the limit', async () => {
    const renderVisual = vi.fn((props: React.HTMLAttributes<HTMLElement>) => <span {...props} />)
    function Example({characterLimit}: {characterLimit?: number}) {
      return (
        <TextInput.Root characterLimit={characterLimit}>
          <TextInput.InputGroup>
            <TextInput.Input aria-label="Query" />
            <TextInput.TrailingVisual render={renderVisual}>Hint</TextInput.TrailingVisual>
          </TextInput.InputGroup>
          <TextInput.CharacterCounter />
        </TextInput.Root>
      )
    }
    const {rerender, container} = render(<Example characterLimit={5} />)
    const input = page.getByRole('textbox', {name: 'Query'})
    // Focus changes the shared state, so count renders after the input is focused.
    await userEvent.click(input)
    await expect.element(input).toHaveFocus()
    const rendersBeforeTyping = renderVisual.mock.calls.length
    await userEvent.type(input, 'abc')
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="TextInput.CharacterCounter"]'))
      .toHaveTextContent('2 characters remaining')
    expect(renderVisual).toHaveBeenCalledTimes(rendersBeforeTyping)
    await userEvent.type(input, 'def')
    await expect.element(input).toHaveAttribute('aria-invalid', 'true')
    rerender(<Example />)
    await expect.element(input).toHaveValue('abcdef')
    await expect.element(input).not.toHaveAttribute('aria-invalid')
  })

  it('uses the render target when JavaScript callers supply both as and render', async () => {
    render(
      <TextInput.Root>
        <TextInput.InputGroup>
          {/* @ts-expect-error JavaScript callers can supply both props */}
          <TextInput.Input as="textarea" render={<input aria-label="Query" />} />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    expect(page.getByRole('textbox', {name: 'Query'}).element()).toBeInstanceOf(HTMLInputElement)
  })

  it('merges render target refs and handlers and shares the action alias', async () => {
    const partRef = React.createRef<HTMLInputElement>()
    const targetRef = React.createRef<HTMLInputElement>()
    const onFocus = vi.fn()
    const {container} = render(
      <TextInput.Root>
        <TextInput.InputGroup>
          <TextInput.Input ref={partRef} onFocus={onFocus} render={<input ref={targetRef} aria-label="Query" />} />
        </TextInput.InputGroup>
      </TextInput.Root>,
    )
    await userEvent.click(page.getByRole('textbox', {name: 'Query'}))
    expect(partRef.current).toBe(targetRef.current)
    expect(onFocus).toHaveBeenCalledOnce()
    expect(container.querySelector('[data-focused]')).toBeInTheDocument()
    expect(TextInput.Action).toBe(TextInput.TrailingAction)
  })
})
