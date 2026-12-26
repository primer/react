import {page, userEvent} from 'vitest/browser'
import {describe, expect, it, vi} from 'vitest'
import {render as HTMLRender, act} from '@testing-library/react'
import type React from 'react'
import Token from '../Token'
import type {TokenSizeKeys} from '../TokenBase'
import {tokenSizes} from '../constants'
import {IssueLabelToken} from '..'
import {implementsClassName} from '../../utils/testing'
import classes from '../Token.module.css'
import issueClasses from '../IssueLabelToken.module.css'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const testTokenComponent = (Component: React.ComponentType<React.PropsWithChildren<any>>) => {
  it('renders with a remove button', async () => {
    const onRemoveMock = vi.fn()
    HTMLRender(<Component text="token" onRemove={onRemoveMock} />)
    await expect.element(page.getByRole('button')).toBeInTheDocument()
  })

  it('renders button inside the token when the token also has a remove button', () => {
    const onRemoveMock = vi.fn()
    HTMLRender(<Component as="button" text="token" onRemove={onRemoveMock} />)

    expect(
      page
        .getByRole('button', {name: /^token/})
        .element()
        .tagName.toLowerCase(),
    ).toEqual('button')
  })

  it('renders anchor inside the token when the token also has a remove button', () => {
    const onRemoveMock = vi.fn()
    HTMLRender(<Component as="a" text="token" onRemove={onRemoveMock} />)

    expect(
      page
        .getByText(/^token/)
        .element()
        .tagName.toLowerCase(),
    ).toEqual('a')
  })

  it('renders all sizes', () => {
    const onRemoveMock = vi.fn()
    const tokenSizeKeys = Object.keys(tokenSizes)

    for (const tokenSizeKey of tokenSizeKeys) {
      const {container} = HTMLRender(
        <Component text="token" size={tokenSizeKey as TokenSizeKeys} onRemove={onRemoveMock} />,
      )
      expect(container.firstChild).toBeInTheDocument()
    }
  })

  it('calls onRemove when the user clicks the remove button', async () => {
    const onRemove = vi.fn()
    HTMLRender(<Component text="token" onRemove={onRemove} />)

    await userEvent.click(page.getByRole('button'))

    expect(onRemove).toHaveBeenCalled()
  })

  it.each(['a', 'button'] as const)(
    'makes the remove button keyboard focusable for an interactive "%s" token',
    async as => {
      const onRemove = vi.fn()
      HTMLRender(<Component as={as} href="#" text="label" onRemove={onRemove} />)
      const removeButton = page.getByRole('button', {name: 'Remove label', exact: true})
      await expect.element(removeButton).toBeInTheDocument()
      expect(removeButton.element().getAttribute('tabindex')).not.toEqual('-1')
      expect(removeButton.element().closest('[aria-hidden="true"]')).toBeNull()
      await userEvent.click(removeButton)
      expect(onRemove).toHaveBeenCalledTimes(1)
    },
  )

  it('calls onRemove when the user keys Backspace on a focused Token', async () => {
    const onRemoveMock = vi.fn()
    HTMLRender(<Component text="token" onRemove={onRemoveMock} tabIndex={0} data-testid="token" />)
    const domNode = page.getByTestId('token')
    act(() => domNode.element().focus())
    await expect.element(domNode).toHaveFocus()
    await userEvent.keyboard('{Backspace}')

    expect(onRemoveMock).toHaveBeenCalled()
  })

  it('adds className to rendered component', () => {
    HTMLRender(<Component text="token" className="testing-class" />)
    const domNode = page.getByText('token')

    expect(domNode.element().parentElement).toHaveClass('testing-class')
  })

  it('renders with correct data-cursor-is-interactive attribute for button element', () => {
    HTMLRender(<Component as="button" text="token" />)
    const domNode = page.getByText('token')

    expect(domNode.element().parentElement).toHaveAttribute('data-cursor-is-interactive', 'true')
  })

  it('renders with correct data-cursor-is-interactive attribute for anchor element', () => {
    HTMLRender(<Component as="a" text="token" />)
    const domNode = page.getByText('token')

    expect(domNode.element().parentElement).toHaveAttribute('data-cursor-is-interactive', 'true')
  })

  it('renders with correct data-cursor-is-interactive attribute for span with onClick', () => {
    const onClick = vi.fn()
    HTMLRender(<Component text="token" onClick={onClick} />)
    const domNode = page.getByText('token')

    expect(domNode.element().parentElement).toHaveAttribute('data-cursor-is-interactive', 'true')
  })

  it('renders with correct data-cursor-is-interactive attribute for non-interactive span', () => {
    HTMLRender(<Component text="token" />)
    const domNode = page.getByText('token')

    expect(domNode.element().parentElement).toHaveAttribute('data-cursor-is-interactive', 'false')
  })
}

describe('Token components', () => {
  describe('Token', () => {
    implementsClassName(Token, classes.Token)
    testTokenComponent(Token)

    it.each(['ltr', 'rtl'])('spaces the leading visual and remove button in %s', dir => {
      const {getByTestId, getByRole, getByText} = HTMLRender(
        <div dir={dir}>
          <Token
            data-testid="token"
            text="token"
            size="medium"
            leadingVisual={() => <span data-testid="visual">+</span>}
            onRemove={vi.fn()}
          />
        </div>,
      )

      const token = getByTestId('token').getBoundingClientRect()
      const visual = getByTestId('visual').getBoundingClientRect()
      const text = getByText('token').getBoundingClientRect()
      const button = getByRole('button').getBoundingClientRect()
      expect(dir === 'rtl' ? token.right - visual.right : visual.left - token.left).toBe(7)
      expect(dir === 'rtl' ? visual.left - text.right : text.left - visual.right).toBe(4)
      expect(dir === 'rtl' ? text.left - button.right : button.left - text.right).toBe(5)
      expect(dir === 'rtl' ? button.left : button.right).toBe(dir === 'rtl' ? token.left : token.right)
    })

    it('renders with a leadingVisual', () => {
      const {container} = HTMLRender(
        <Token text="token" leadingVisual={() => <div style={{backgroundColor: 'blue'}} />} />,
      )
      expect(container.firstChild).toBeInTheDocument()
    })
  })

  describe('IssueLabelToken', () => {
    implementsClassName(IssueLabelToken, issueClasses.IssueLabel)
    testTokenComponent(IssueLabelToken)

    it('renders default fill color', () => {
      const onRemoveMock = vi.fn()
      const {container} = HTMLRender(<IssueLabelToken text="token" onRemove={onRemoveMock} />)
      expect(container.firstChild).toBeInTheDocument()
    })

    it('renders custom fill color', () => {
      const onRemoveMock = vi.fn()
      const {container} = HTMLRender(<IssueLabelToken text="token" fillColor="#0366d6" onRemove={onRemoveMock} />)
      expect(container.firstChild).toBeInTheDocument()
    })
  })
})
