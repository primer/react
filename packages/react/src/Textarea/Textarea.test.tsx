import {page, userEvent} from 'vitest/browser'
import React from 'react'
import {renderToString} from 'react-dom/server'
import FormControl from '../FormControl'
import Textarea from '../Textarea'
import {render, fireEvent, act} from '@testing-library/react'
import {describe, expect, it, vi, beforeEach, afterEach} from 'vitest'
import classes from './TextArea.module.css'
import {implementsClassName} from '../utils/testing'
import textInputClasses from '../internal/components/TextInputWrapper.module.css'
import {SCREEN_READER_DELAY} from '../utils/character-counter'
import {createRenderCounter} from '../utils/testing/profiler'
import type {LiveRegionElement} from '@primer/live-region-element'

function getPoliteAnnouncement(): string {
  const liveRegion = document.querySelector('live-region') as LiveRegionElement | null
  return liveRegion?.getMessage('polite') ?? ''
}

function getCSSRules(selector: string): Array<CSSStyleRule> {
  return Array.from(document.styleSheets).flatMap(sheet => {
    return Array.from(sheet.cssRules).filter((rule): rule is CSSStyleRule => {
      if (rule instanceof CSSStyleRule) {
        return rule.selectorText === selector
      }
      return false
    })
  })
}

describe('Textarea', () => {
  implementsClassName(Textarea, textInputClasses.TextInputBaseWrapper)
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('renders a valid textarea input', async () => {
    render(<Textarea />)
    await expect.element(page.getByRole('textbox')).toBeInTheDocument()
  })

  it.each([
    {label: 'true', props: {contrast: true}},
    {label: 'false', props: {contrast: false}},
    {label: 'omitted', props: {}},
  ])('preserves deprecated contrast behavior when $label', async ({props}) => {
    const {container} = render(<Textarea {...props} />)
    const textarea = page.getByRole('textbox')
    const wrapper = container.querySelector<HTMLElement>(':first-child')

    if (props.contrast) {
      expect(wrapper).toHaveAttribute('data-contrast', 'true')
    } else {
      expect(wrapper).not.toHaveAttribute('data-contrast')
    }

    await expect.element(textarea).not.toHaveAttribute('contrast')
    await expect.element(textarea).toBeEnabled()
  })

  it('renders data-component attribute', async () => {
    render(<Textarea />)
    await expect.element(page.getByRole('textbox')).toHaveAttribute('data-component', 'Textarea')
  })

  it('renders an empty textarea by default', async () => {
    render(<Textarea />)
    await expect.element(page.getByRole('textbox')).toHaveValue('')
  })

  it('renders an uncontrolled component correctly', async () => {
    const sideEffectValue = 'mock value 2'

    const MockComponent = () => {
      const ref = React.useRef<HTMLTextAreaElement>(null)

      React.useEffect(() => {
        if (ref.current) {
          ref.current.value = sideEffectValue
        }
      }, [ref])

      return <Textarea ref={ref} />
    }

    render(<MockComponent />)
    await expect.element(page.getByRole('textbox')).toHaveValue(sideEffectValue)
  })

  it('renders an optional block prop correctly', () => {
    const {container} = render(<Textarea block />)
    const style = window.getComputedStyle(container.firstElementChild!)
    expect(style.display).toBe('flex')

    const rules = getCSSRules(`.${classes.TextArea}`)
    const has100PercentWidth = rules.some(rule => {
      return rule.style.width && rule.style.width === '100%'
    })
    expect(has100PercentWidth).toBe(true)
  })

  it('renders default resize values correctly', async () => {
    render(<Textarea />)
    const textareaElement = page.getByRole('textbox')

    await expect.element(textareaElement).toBeInTheDocument()
    const rules = getCSSRules(`.${classes.TextArea}`)
    const hasResizeDeclaration = rules.some(rule => {
      return rule.style.resize && rule.style.resize === 'both'
    })
    expect(hasResizeDeclaration).toBe(true)
  })

  it('renders none resize values correctly', async () => {
    render(<Textarea resize="none" />)
    const textareaElement = page.getByRole('textbox')

    await expect.element(textareaElement).toBeInTheDocument()
    const rules = getCSSRules(`.${classes.TextArea}[data-resize="none"]`)
    const hasResizeDeclaration = rules.some(rule => {
      return rule.style.resize && rule.style.resize === 'none'
    })
    expect(hasResizeDeclaration).toBe(true)
  })

  it('enables automatic sizing without changing resize behavior', async () => {
    render(<Textarea autoSize resize="vertical" />)
    const textareaElement = page.getByRole('textbox')

    await expect.element(textareaElement).toHaveAttribute('data-auto-size', 'true')
    await expect.element(textareaElement).toHaveAttribute('data-resize', 'vertical')

    const rules = getCSSRules(`.${classes.TextArea}[data-auto-size="true"]`)
    expect(rules.some(rule => rule.style.getPropertyValue('field-sizing') === 'content')).toBe(true)
  })

  it('renders a value in the textarea', async () => {
    const mockValue = 'mock value'
    const onChange = vi.fn()
    render(<Textarea onChange={onChange} value={mockValue} />)

    await expect.element(page.getByRole('textbox')).toHaveValue(mockValue)
  })

  it('can render an inactive textarea', async () => {
    const handleChange = vi.fn()
    const {rerender} = render(<Textarea disabled onChange={handleChange} />)

    const textareaElement = page.getByRole('textbox')
    await expect.element(textareaElement).toBeDisabled()
    await expect.element(textareaElement).toHaveAttribute('disabled')

    // Native browser clicks wait for disabled controls to become enabled.
    fireEvent.click(textareaElement.element())

    expect(handleChange).not.toHaveBeenCalled()

    // remove disabled attribute and retest
    rerender(<Textarea onChange={handleChange} />)

    await expect.element(textareaElement).toBeEnabled()
    await expect.element(textareaElement).not.toHaveAttribute('disabled')
  })

  it('renders an aria-required attribute correctly', async () => {
    render(<Textarea required />)
    const textareaElement = page.getByRole('textbox')
    await expect.element(textareaElement).toHaveAttribute('aria-required', 'true')
  })

  it('renders an invalid aria state when validation prop indicates an error', async () => {
    const {rerender} = render(<Textarea />)
    const textareaElement = page.getByRole('textbox')
    await expect.element(textareaElement).toHaveAttribute('aria-invalid', 'false')

    rerender(<Textarea validationStatus="success" />)
    await expect.element(textareaElement).toHaveAttribute('aria-invalid', 'false')

    rerender(<Textarea validationStatus="error" />)
    await expect.element(textareaElement).toHaveAttribute('aria-invalid', 'true')
  })

  it('renders textarea with minHeight and maxHeight styles', () => {
    const minHeight = 100
    const maxHeight = 200
    render(<Textarea minHeight={minHeight} maxHeight={maxHeight} />)

    const textareaElement = page.getByRole('textbox')
    const style = window.getComputedStyle(textareaElement.element())

    expect(style.minHeight).toBe(`${minHeight}px`)
    expect(style.maxHeight).toBe(`${maxHeight}px`)
  })

  describe('character counter', () => {
    afterEach(() => {
      // The announcement live region is shared and appended to the document, so
      // remove it between tests to avoid leaking messages across cases.
      document.querySelector('live-region')?.remove()
    })

    it('should render character counter when characterLimit is provided', () => {
      const {container} = render(<Textarea characterLimit={100} />)
      expect(container.textContent).toContain('100 characters remaining')
    })

    it('describes an initially over-limit controlled value alongside the caption', async () => {
      const renderField = (value: string) => (
        <FormControl>
          <FormControl.Label>Bio</FormControl.Label>
          <Textarea characterLimit={10} value={value} onChange={() => {}} />
          <FormControl.Caption>Keep it concise</FormControl.Caption>
        </FormControl>
      )
      const {rerender, container} = render(renderField('Hello World!'))
      const textarea = page.getByRole('textbox', {name: 'Bio'})

      expect(container.textContent).toContain('2 characters over')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'true')
      await expect
        .element(textarea)
        .toHaveAccessibleDescription('You can enter up to 10 characters Keep it concise 2 characters over')

      rerender(renderField('Hello'))

      expect(container.textContent).toContain('5 characters remaining')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'false')
      await expect.element(textarea).toHaveAccessibleDescription('You can enter up to 10 characters Keep it concise')
    })

    it('should update character count on input', async () => {
      const {container} = render(<Textarea characterLimit={100} />)
      const textarea = page.getByRole('textbox')

      await userEvent.type(textarea, 'Hello World')
      expect(container.textContent).toContain('89 characters remaining')
    })

    it('should show singular "character" when one character remains', async () => {
      const {container} = render(<Textarea characterLimit={5} />)
      const textarea = page.getByRole('textbox')

      await userEvent.type(textarea, 'Test')
      expect(container.textContent).toContain('1 character remaining')
    })

    it('should show error state when character limit is exceeded', async () => {
      const {container} = render(<Textarea characterLimit={10} />)
      const textarea = page.getByRole('textbox')

      await userEvent.type(textarea, 'This is a very long text')
      expect(container.textContent).toContain('characters over')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'true')
    })

    it('should show alert icon when character limit is exceeded', async () => {
      const {container} = render(<Textarea characterLimit={10} />)
      const textarea = page.getByRole('textbox')

      await userEvent.type(textarea, 'This is too long')
      const icon = container.querySelector('svg')
      expect(icon).toBeInTheDocument()
    })

    it('updates the count after a reset and when the same character is typed again', async () => {
      const {container} = render(
        <form>
          <Textarea defaultValue="ab" characterLimit={2} />
          <button type="reset">Reset</button>
        </form>,
      )
      const textarea = page.getByRole('textbox')
      await userEvent.type(textarea, 'c')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'true')

      await userEvent.click(page.getByRole('button', {name: 'Reset'}))
      await expect.element(textarea).toHaveValue('ab')
      await expect.element(container).toHaveTextContent('0 characters remaining')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'false')
      await expect.element(textarea).toHaveAccessibleDescription('You can enter up to 2 characters')

      await userEvent.type(textarea, 'c')
      await expect.element(textarea).toHaveAccessibleDescription('You can enter up to 2 characters 1 character over')
    })

    it('counts text entered while the character limit was disabled', async () => {
      const {container, rerender} = render(<Textarea />)
      const textarea = page.getByRole('textbox')
      await userEvent.type(textarea, 'abcdefgh')

      rerender(<Textarea characterLimit={5} />)
      await expect.element(container).toHaveTextContent('3 characters over')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'true')

      rerender(<Textarea />)
      await userEvent.clear(textarea)
      rerender(<Textarea characterLimit={5} />)
      await expect.element(container).toHaveTextContent('5 characters remaining')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'false')
    })

    it('counts text entered before hydration', () => {
      const field = <Textarea characterLimit={5} />
      const container = document.createElement('div')
      container.innerHTML = renderToString(field)
      const textarea = container.querySelector('textarea')!
      textarea.value = 'abcdefgh'

      render(field, {container, hydrate: true})
      expect(textarea).toHaveValue('abcdefgh')
      expect(container.textContent).toContain('3 characters over')
      expect(textarea).toHaveAttribute('aria-invalid', 'true')
    })

    it('should clear error state when back under limit', async () => {
      const {container} = render(<Textarea characterLimit={10} />)
      const textarea = page.getByRole('textbox')

      await userEvent.type(textarea, 'This is a very long text')
      expect(container.textContent).toContain('characters over')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'true')
      await expect.element(textarea).toHaveAccessibleDescription('You can enter up to 10 characters 14 characters over')

      await userEvent.clear(textarea)
      await userEvent.type(textarea, 'Short text')

      expect(container.textContent).toContain('characters remaining')
      await expect.element(textarea).toHaveAttribute('aria-invalid', 'false')
      await expect.element(textarea).toHaveAccessibleDescription('You can enter up to 10 characters')
    })

    it('should have aria-describedby pointing to static message', () => {
      const {container} = render(<Textarea characterLimit={100} />)
      const textarea = page.getByRole('textbox')
      const describedBy = textarea.element().getAttribute('aria-describedby')
      expect(describedBy).toBeTruthy()

      const staticMessage = Array.from(container.querySelectorAll('[id]')).find(el =>
        el.textContent.includes('You can enter up to'),
      )
      expect(staticMessage).toBeTruthy()
      expect(describedBy).toContain(staticMessage?.id)
    })

    it('does not announce the counter on show', () => {
      render(<Textarea characterLimit={100} />)
      expect(getPoliteAnnouncement()).toBe('')
    })

    it('should have static screen reader message', () => {
      const {container} = render(<Textarea characterLimit={100} />)
      expect(container.textContent).toContain('You can enter up to 100 characters')
    })

    it('should show singular character in static message when limit is 1', () => {
      const {container} = render(<Textarea characterLimit={1} />)
      expect(container.textContent).toContain('You can enter up to 1 character')
    })

    it('should not announce on initial load', () => {
      render(<Textarea characterLimit={100} defaultValue="Hello World" />)
      expect(getPoliteAnnouncement()).toBe('')
    })

    it('announces the updated remaining count after a change', async () => {
      // The remaining-count message is derived in render and announced (debounced)
      // through the shared live region. Uses fireEvent + fake timers because
      // userEvent deadlocks with fake timers in the browser test environment and
      // the announcement is debounced (real timers would be slow and flaky).
      vi.useFakeTimers()
      try {
        render(<Textarea characterLimit={100} />)

        fireEvent.change(page.getByRole('textbox').element(), {target: {value: 'Hello'}})
        // Nothing is announced until the debounce delay elapses.
        expect(getPoliteAnnouncement()).toBe('')

        await act(async () => {
          // Let the MutationObserver schedule the debounced announcement, then
          // advance past the delay so the live region updates.
          await Promise.resolve()
          await vi.advanceTimersByTimeAsync(SCREEN_READER_DELAY)
        })

        expect(getPoliteAnnouncement()).toBe('95 characters remaining')
      } finally {
        vi.useRealTimers()
      }
    })

    it('derives the character counter without an extra commit on mount', async () => {
      // The counter/validation are derived during render. The previous effect-synced
      // implementation forced an extra commit after mount to populate the counter, so
      // assert mount produces no follow-up update renders.
      const [Wrap, counter] = createRenderCounter()
      render(
        <Wrap>
          <Textarea characterLimit={100} />
        </Wrap>,
      )
      await act(async () => {})

      expect(counter.updateCount).toBe(0)
    })

    it('commits once per controlled value change without cascading', async () => {
      const [Wrap, counter] = createRenderCounter()
      const {rerender} = render(
        <Wrap>
          <Textarea characterLimit={100} value="Hello" onChange={() => {}} />
        </Wrap>,
      )
      await act(async () => {})
      counter.reset()

      rerender(
        <Wrap>
          <Textarea characterLimit={100} value="Hello World" onChange={() => {}} />
        </Wrap>,
      )
      await act(async () => {})

      expect(counter.updateCount).toBe(1)
    })
  })
})
