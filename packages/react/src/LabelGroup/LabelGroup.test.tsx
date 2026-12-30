import type React from 'react'
import {act, render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {describe, it, expect, vi} from 'vitest'
import BaseStyles from '../BaseStyles'
import LabelGroup from '.'
import Label from '../Label'
import {implementsClassName} from '../utils/testing'
import classes from './LabelGroup.module.css'

const ThemeAndStyleContainer: React.FC<React.PropsWithChildren> = ({children}) => <BaseStyles>{children}</BaseStyles>

const AutoTruncateContainer: React.FC<React.PropsWithChildren & {width?: number}> = ({children, width}) => (
  <div style={{width}}>{children}</div>
)

const observe = vi.fn()
const NativeIntersectionObserver = window.IntersectionObserver

describe('LabelGroup', () => {
  implementsClassName(LabelGroup, classes.Container)

  window.IntersectionObserver = vi.fn(function () {
    return {
      observe,
      unobserve: vi.fn(),
      takeRecords: vi.fn(),
      disconnect: vi.fn(),
      root: null,
      rootMargin: '',
      thresholds: [],
    }
  }) as unknown as typeof IntersectionObserver

  it('renders data-component="LabelGroup" on the root element', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup>
          <Label>One</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )
    await expect.element(page.getByRole('list')).toHaveAttribute('data-component', 'LabelGroup')
  })

  it('renders data-component="LabelGroup" on the root element (truncation path)', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={1}>
          <Label>One</Label>
          <Label>Two</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )

    await expect.element(page.getByRole('list')).toHaveAttribute('data-component', 'LabelGroup')
  })

  it('renders a toggle wrapper with data-component="LabelGroup.Toggle" (li for lists, span for non-lists)', async () => {
    const {container, rerender} = render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={1}>
          <Label>One</Label>
          <Label>Two</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )

    const list = page.getByRole('list').element()
    const toggleLi = list.querySelector<HTMLLIElement>('li[data-component="LabelGroup.Toggle"]')
    await expect.element(toggleLi).toBeInTheDocument()

    rerender(
      <ThemeAndStyleContainer>
        <LabelGroup as="div" visibleChildCount={1}>
          <Label>One</Label>
          <Label>Two</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )

    const toggleSpan = container.querySelector<HTMLSpanElement>('span[data-component="LabelGroup.Toggle"]')
    await expect.element(toggleSpan).toBeInTheDocument()
  })

  it('observers intersections on each child', async () => {
    render(
      <ThemeAndStyleContainer>
        <AutoTruncateContainer width={600}>
          <LabelGroup visibleChildCount="auto">
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
            <Label>Six</Label>
            <Label>Seven</Label>
            <Label>Eight</Label>
            <Label>Nine</Label>
            <Label>Ten</Label>
            <Label>Eleven</Label>
            <Label>Twelve</Label>
            <Label>Thirteen</Label>
            <Label>Fourteen</Label>
            <Label>Fifteen</Label>
            <Label>Sixteen</Label>
          </LabelGroup>
        </AutoTruncateContainer>
      </ThemeAndStyleContainer>,
    )

    expect(observe).toHaveBeenCalledTimes(16)
  })

  it('should truncate labels to a specified number', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={3}>
          <Label>One</Label>
          <Label>Two</Label>
          <Label>Three</Label>
          <Label>Four</Label>
          <Label>Five</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )
    const expandButton = page.getByText('+2', {exact: true})

    await expect.element(expandButton).toBeInTheDocument()
  })

  it('updates fixed-count truncation when children are added or removed', async () => {
    const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
    const group = (count: number) => (
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={3}>
          {names.slice(0, count).map(name => (
            <Label key={name}>{name}</Label>
          ))}
        </LabelGroup>
      </ThemeAndStyleContainer>
    )
    const {rerender} = render(group(8))

    await expect.element(page.getByRole('button', {name: 'Show +5 more'})).toBeVisible()
    rerender(group(2))
    await expect.element(page.getByRole('button', {name: /Show \+/})).not.toBeInTheDocument()
    await expect.element(page.getByText('Two', {exact: true})).toBeVisible()

    rerender(group(10))
    await expect.element(page.getByRole('button', {name: 'Show +7 more'})).toBeVisible()
    await expect.element(page.getByText('Three', {exact: true})).toBeVisible()
    await expect.element(page.getByText('Nine', {exact: true})).not.toBeVisible()
    await expect.element(page.getByText('Ten', {exact: true})).not.toBeVisible()
  })

  it('updates auto truncation when children are added or removed', async () => {
    let callback: IntersectionObserverCallback
    const observed: Element[] = []
    const observer = vi.spyOn(window, 'IntersectionObserver').mockImplementation(function (onIntersection) {
      callback = onIntersection
      return {
        observe: (element: Element) => observed.push(element),
        unobserve: vi.fn(),
        takeRecords: vi.fn(),
        disconnect: vi.fn(),
        root: null,
        rootMargin: '',
        thresholds: [],
      }
    })
    const names = ['One', 'Two', 'Three', 'Four']
    const group = (count: number) => (
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount="auto">
          {names.slice(0, count).map(name => (
            <Label key={name}>{name}</Label>
          ))}
        </LabelGroup>
      </ThemeAndStyleContainer>
    )
    const {container, rerender} = render(group(4))
    const notify = () => {
      const entries = Array.from(container.querySelectorAll('[data-index]')).map((target, index) => ({
        target,
        isIntersecting: index < 2,
      }))
      act(() => callback(entries as IntersectionObserverEntry[], {} as IntersectionObserver))
    }

    try {
      notify()
      await expect.element(page.getByRole('button', {name: 'Show +2 more'})).toBeVisible()
      rerender(group(1))
      notify()
      await expect.element(page.getByRole('button', {name: /Show \+/})).not.toBeInTheDocument()

      rerender(group(4))
      const addedItem = page.getByText('Four', {exact: true}).element().parentElement
      expect(observed).toContain(addedItem)
      notify()
      await expect.element(page.getByRole('button', {name: 'Show +2 more'})).toBeVisible()
      await expect.element(page.getByText('Four', {exact: true})).not.toBeVisible()
    } finally {
      observer.mockRestore()
    }
  })

  it('updates auto truncation with real intersection measurements', async () => {
    const observer = vi.spyOn(window, 'IntersectionObserver').mockImplementation(function (callback, options) {
      return new NativeIntersectionObserver(callback, options)
    })
    const group = (count: number) => (
      <ThemeAndStyleContainer>
        <AutoTruncateContainer width={150}>
          <LabelGroup visibleChildCount="auto">
            {['One', 'Two', 'Three', 'Four', 'Five', 'Six'].slice(0, count).map(name => (
              <Label key={name}>{name}</Label>
            ))}
          </LabelGroup>
        </AutoTruncateContainer>
      </ThemeAndStyleContainer>
    )
    try {
      const {rerender} = render(group(1))
      rerender(group(6))
      await expect.element(page.getByRole('button', {name: /Show \+\d+ more/})).toBeVisible()
      await expect.element(page.getByText('Six', {exact: true})).not.toBeVisible()
      rerender(group(1))
      await expect.element(page.getByRole('button', {name: /Show \+/})).not.toBeInTheDocument()
      await expect.element(page.getByText('One', {exact: true})).toBeVisible()
    } finally {
      observer.mockRestore()
    }
  })

  it('only reobserves auto-truncated children when their structure changes', () => {
    const observer = vi.spyOn(window, 'IntersectionObserver')
    const group = (names: string[]) => (
      <LabelGroup visibleChildCount="auto">
        {names.map(name => (
          <Label key={name}>{name}</Label>
        ))}
      </LabelGroup>
    )
    try {
      const {rerender} = render(group(['One', 'Two']))
      expect(observer).toHaveBeenCalledTimes(1)
      rerender(group(['One', 'Two']))
      expect(observer).toHaveBeenCalledTimes(1)
      rerender(group(['Two', 'One']))
      expect(observer).toHaveBeenCalledTimes(2)
    } finally {
      observer.mockRestore()
    }
  })

  it('should expand all tokens into an overlay when overflowStyle="overlay"', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={3} overflowStyle="overlay">
          <Label>One</Label>
          <Label>Two</Label>
          <Label>Three</Label>
          <Label>Four</Label>
          <Label>Five</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )
    const expandButton = page.getByText('+2', {exact: true})
    await userEvent.click(expandButton)
    await expect.element(page.getByRole('button', {name: 'Close', exact: true})).toHaveFocus()
  })

  it('closes the overlay if changing children removes the overflow', async () => {
    const group = (count: number) => (
      <LabelGroup visibleChildCount={1}>
        {['One', 'Two'].slice(0, count).map(name => (
          <Label key={name}>{name}</Label>
        ))}
      </LabelGroup>
    )
    const {rerender} = render(group(2))
    await userEvent.click(page.getByRole('button', {name: 'Show +1 more'}))
    await expect.element(page.getByRole('dialog')).toBeVisible()
    rerender(group(1))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    rerender(group(2))
    await expect.element(page.getByRole('button', {name: 'Show +1 more'})).toBeVisible()
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the auto overflow overlay open until the remaining children are measured', async () => {
    let callback: IntersectionObserverCallback
    const observer = vi.spyOn(window, 'IntersectionObserver').mockImplementation(function (onIntersection) {
      callback = onIntersection
      return {
        observe: vi.fn(),
        unobserve: vi.fn(),
        takeRecords: vi.fn(),
        disconnect: vi.fn(),
        root: null,
        rootMargin: '',
        thresholds: [],
      }
    })
    const group = (count: number) => (
      <LabelGroup visibleChildCount="auto">
        {['One', 'Two', 'Three', 'Four', 'Five'].slice(0, count).map(name => (
          <Label key={name}>{name}</Label>
        ))}
      </LabelGroup>
    )
    try {
      const {container, rerender} = render(group(5))
      const notify = (visibleCount: number) => {
        const entries = Array.from(container.querySelectorAll('[data-index]')).map((target, index) => ({
          target,
          isIntersecting: index < visibleCount,
        }))
        act(() => callback(entries as IntersectionObserverEntry[], {} as IntersectionObserver))
      }
      notify(3)
      await userEvent.click(page.getByRole('button', {name: 'Show +2 more'}))
      rerender(group(3))
      await expect.element(page.getByRole('dialog')).toBeVisible()
      notify(2)
      await expect.element(page.getByRole('dialog')).toBeVisible()
      notify(3)
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
      await expect.element(page.getByRole('button', {name: /Show \+/})).not.toBeInTheDocument()
    } finally {
      observer.mockRestore()
    }
  })

  it('should expand all tokens in place when overflowStyle="inline"', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={3} overflowStyle="inline">
          <Label>One</Label>
          <Label>Two</Label>
          <Label>Three</Label>
          <Label>Four</Label>
          <Label>Five</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )
    const expandButton = page.getByText('+2', {exact: true})
    const fourthLabel = page.getByText('Four', {exact: true})

    await expect.element(fourthLabel).not.toBeVisible()

    await userEvent.click(expandButton)

    await expect.element(fourthLabel).toBeVisible()
  })

  it('keeps new children visible while inline overflow is expanded and truncates them on collapse', async () => {
    const group = (count: number) => (
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={1} overflowStyle="inline">
          {['One', 'Two', 'Three'].slice(0, count).map(name => (
            <Label key={name}>{name}</Label>
          ))}
        </LabelGroup>
      </ThemeAndStyleContainer>
    )
    const {rerender} = render(group(2))
    await userEvent.click(page.getByRole('button', {name: 'Show +1 more'}))
    rerender(group(3))
    await expect.element(page.getByText('Three', {exact: true})).toBeVisible()
    await userEvent.click(page.getByRole('button', {name: 'Show less'}))
    await expect.element(page.getByRole('button', {name: 'Show +2 more'})).toBeVisible()
    await expect.element(page.getByText('Three', {exact: true})).not.toBeVisible()
  })

  it('should focus the collapse button when expanded, and the expand button when collapsed', async () => {
    render(
      <ThemeAndStyleContainer>
        <LabelGroup visibleChildCount={3} overflowStyle="inline">
          <Label>One</Label>
          <Label>Two</Label>
          <Label>Three</Label>
          <Label>Four</Label>
          <Label>Five</Label>
        </LabelGroup>
      </ThemeAndStyleContainer>,
    )

    // Expand
    await userEvent.click(page.getByText('+2', {exact: true}))
    await expect.element(page.getByRole('button', {name: 'Show less', exact: true})).toHaveFocus()

    // Collapse
    await userEvent.click(page.getByRole('button', {name: 'Show less', exact: true}))
    await expect.element(page.getByRole('button', {name: 'Show +2 more', exact: true})).toHaveFocus()
  })

  describe('should render as ul by default', () => {
    it('without truncation', async () => {
      render(
        <ThemeAndStyleContainer>
          <LabelGroup>
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).toBeInTheDocument()
      expect(list.element().tagName).toBe('UL')
      await expect.element(list).toHaveAttribute('data-list', 'true')
      expect(list.element().querySelectorAll('li')).toHaveLength(5)
    })

    it('with truncation', async () => {
      render(
        <ThemeAndStyleContainer>
          <LabelGroup visibleChildCount={3}>
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).toBeInTheDocument()
      expect(list.element().tagName).toBe('UL')
      await expect.element(list).toHaveAttribute('data-list', 'true')
      // account for "show more" button
      expect(list.element().querySelectorAll('li')).toHaveLength(6)
    })
  })

  describe('should render as custom element when `as` is provided', () => {
    it('without truncation', async () => {
      const {container} = render(
        <ThemeAndStyleContainer>
          <LabelGroup as="div">
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).not.toBeInTheDocument()
      const labelGroupDiv = container.querySelectorAll('div')[1]
      expect(labelGroupDiv.querySelectorAll('li')).toHaveLength(0)
      expect(labelGroupDiv.querySelectorAll('span')).toHaveLength(5)
      await expect.element(labelGroupDiv).not.toHaveAttribute('data-list')
    })

    it('with truncation', async () => {
      const {container} = render(
        <ThemeAndStyleContainer>
          <LabelGroup as="div" visibleChildCount={2}>
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).not.toBeInTheDocument()
      const labelGroupDiv = container.querySelectorAll('div')[1]
      expect(labelGroupDiv.querySelectorAll('li')).toHaveLength(0)
      expect(labelGroupDiv.querySelectorAll(':scope > span[data-index]')).toHaveLength(5)
      await expect
        .element(labelGroupDiv.querySelector<HTMLSpanElement>('span[data-component="LabelGroup.Toggle"]'))
        .toBeInTheDocument()
      await expect.element(labelGroupDiv).not.toHaveAttribute('data-list')
    })
  })

  describe('should render children as list items when rendered as ol', () => {
    it('without truncation', async () => {
      render(
        <ThemeAndStyleContainer>
          <LabelGroup as={'ol'}>
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).toBeInTheDocument()
      expect(list.element().tagName).toBe('OL')
      await expect.element(list).toHaveAttribute('data-list', 'true')
      expect(list.element().querySelectorAll('li')).toHaveLength(5)
    })
    it('with truncation', async () => {
      render(
        <ThemeAndStyleContainer>
          <LabelGroup as={'ol'} visibleChildCount={1}>
            <Label>One</Label>
            <Label>Two</Label>
            <Label>Three</Label>
            <Label>Four</Label>
            <Label>Five</Label>
          </LabelGroup>
        </ThemeAndStyleContainer>,
      )
      const list = page.getByRole('list')
      await expect.element(list).toBeInTheDocument()
      expect(list.element().tagName).toBe('OL')
      await expect.element(list).toHaveAttribute('data-list', 'true')
      // account for "show more" button
      expect(list.element().querySelectorAll('li')).toHaveLength(6)
    })
  })
})
