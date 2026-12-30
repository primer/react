import {act, fireEvent, render} from '@testing-library/react'
import {createRef, forwardRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import {EyeIcon, FileCodeIcon, PeopleIcon, PlusIcon} from '@primer/octicons-react'
import {page, userEvent} from 'vitest/browser'
import {describe, expect, it, vi} from 'vitest'
import BaseStyles from '../BaseStyles'
import {SegmentedControl} from '../SegmentedControl'
import {Tooltip} from '../TooltipV2'
import {implementsClassName, withExpectedConsoleError} from '../utils/testing'
import {asSlot} from '../utils/as-slot'
import classes from './SegmentedControl.module.css'

const segmentData = [
  {
    label: 'Preview',
    description: 'This preview does blah.',
    id: 'preview',
    iconLabel: 'EyeIcon',
    icon: () => <EyeIcon aria-label="EyeIcon" />,
  },
  {
    label: 'Raw',
    description: 'This shows the raw content.',
    id: 'raw',
    iconLabel: 'FileCodeIcon',
    icon: () => <FileCodeIcon aria-label="FileCodeIcon" />,
  },
  {
    label: 'Blame',
    description: 'This shows the blame.',
    id: 'blame',
    iconLabel: 'PeopleIcon',
    icon: () => <PeopleIcon aria-label="PeopleIcon" />,
  },
]

describe('SegmentedControl', () => {
  implementsClassName(props => <SegmentedControl aria-label="File view" {...props} />, classes.SegmentedControl)

  it('renders data-component attribute on the root', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}) => (
          <SegmentedControl.Button key={label}>{label}</SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('list')).toHaveAttribute('data-component', 'SegmentedControl')
  })

  it('renders the subtle variant', async () => {
    render(
      <SegmentedControl aria-label="File view" variant="subtle">
        <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('list')).toHaveAttribute('data-variant', 'subtle')
  })

  it('renders the subtle variant responsively', async () => {
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown', regular: 'subtle', wide: 'subtle'}}>
        <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
      </SegmentedControl>,
    )
    const list = page.getByRole('list', {includeHidden: true})

    await expect.element(list).toHaveAttribute('data-variant-narrow', 'dropdown')
    await expect.element(list).toHaveAttribute('data-variant-regular', 'subtle')
    await expect.element(list).toHaveAttribute('data-variant-wide', 'subtle')
  })

  it('renders data-component attribute on segmented control buttons', async () => {
    render(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button>Preview</SegmentedControl.Button>
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('listitem')).toHaveAttribute('data-component', 'SegmentedControl.Button')
  })

  it('renders dividers without including them in selection indices', async () => {
    const onChange = vi.fn()
    const {container} = render(
      <SegmentedControl aria-label="File view" variant="subtle" onChange={onChange}>
        <SegmentedControl.Button>Preview</SegmentedControl.Button>
        <SegmentedControl.Divider />
        <SegmentedControl.Button>Raw</SegmentedControl.Button>
      </SegmentedControl>,
    )

    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SegmentedControl.Divider"]'))
      .toBeInTheDocument()
    await userEvent.click(page.getByRole('button', {name: 'Raw'}))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('renders wrapped dividers in the segmented control and dropdown', async () => {
    const onChange = vi.fn()
    const WrappedDivider = asSlot(() => <SegmentedControl.Divider />, SegmentedControl.Divider)
    const {container} = render(
      <SegmentedControl
        aria-label="File view"
        variant={{narrow: 'dropdown', regular: 'subtle', wide: 'subtle'}}
        onChange={onChange}
      >
        <SegmentedControl.Button>Preview</SegmentedControl.Button>
        <WrappedDivider />
        <SegmentedControl.Button>Raw</SegmentedControl.Button>
      </SegmentedControl>,
    )

    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SegmentedControl.Divider"]'))
      .toBeInTheDocument()
    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
    await expect
      .element(document.querySelector<HTMLElement>('[data-component="ActionList.Divider"]'))
      .toBeInTheDocument()
    await userEvent.click(page.getByRole('menuitemradio', {name: 'Raw'}))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('renders data-component attribute on segmented control icon buttons', async () => {
    render(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.IconButton icon={() => <EyeIcon />} aria-label="Preview" />
      </SegmentedControl>,
    )

    await expect
      .element(page.getByRole('button', {name: 'Preview'}).element().closest<HTMLElement>('li'))
      .toHaveAttribute('data-component', 'SegmentedControl.IconButton')
  })

  it('renders with a selected segment - controlled', () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button selected={index === 1} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const selectedButton = page.getByText('Raw', {exact: true}).element().closest<HTMLElement>('button')

    expect(selectedButton?.getAttribute('aria-pressed')).toBe('true')
  })

  it('renders with a selected segment - uncontrolled', () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button defaultSelected={index === 1} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const selectedButton = page.getByText('Raw', {exact: true}).element().closest<HTMLElement>('button')

    expect(selectedButton?.getAttribute('aria-pressed')).toBe('true')
  })

  it('renders the dropdown variant', async () => {
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}}>
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button selected={index === 1} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )
    const button = page.getByRole('button', {name: `${segmentData[1].label}, File view`})

    await expect.element(button).toBeInTheDocument()
    await expect.element(button).toHaveAttribute('aria-haspopup', 'true')
  })

  it('renders the hideLabels variant', async () => {
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'hideLabels'}}>
        {segmentData.map(({label, icon}, index) => (
          <SegmentedControl.Button leadingVisual={icon} selected={index === 1} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    for (const datum of segmentData) {
      const labelledButton = page.getByRole('button', {name: datum.iconLabel})
      await expect.element(labelledButton).toBeInTheDocument()
    }
  })

  it('renders the first segment as selected if no child has the `selected` prop passed', () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}) => (
          <SegmentedControl.Button key={label}>{label}</SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const selectedButton = page.getByText('Preview', {exact: true}).element().closest<HTMLElement>('button')
    if (!selectedButton) {
      throw new Error('Expected selected button')
    }

    expect(selectedButton.getAttribute('aria-pressed')).toBe('true')
  })

  it('renders segments with segment labels that have leading icons', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label, icon}, index) => (
          <SegmentedControl.Button selected={index === 0} leadingVisual={icon} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    for (const datum of segmentData) {
      const iconEl = page.getByLabelText(datum.iconLabel)
      await expect.element(iconEl).toBeInTheDocument()
    }
  })

  it('renders segments with accessible icon-only labels', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label, icon}) => (
          <SegmentedControl.IconButton icon={icon} aria-label={label} key={label} />
        ))}
      </SegmentedControl>,
    )

    for (const datum of segmentData) {
      const labelledButton = page.getByLabelText(datum.label)
      await expect.element(labelledButton).toBeInTheDocument()
    }
  })

  it('renders IconButton with aria-pressed when selected', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label, icon}, index) => (
          <SegmentedControl.IconButton icon={icon} aria-label={label} selected={index === 1} key={label} />
        ))}
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('button', {name: 'Raw'})).toHaveAttribute('aria-pressed', 'true')
    await expect.element(page.getByRole('button', {name: 'Preview'})).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders icon button with tooltip as label', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label, icon}) => (
          <SegmentedControl.IconButton icon={icon} aria-label={label} key={label} />
        ))}
      </SegmentedControl>,
    )

    for (const datum of segmentData) {
      const labelledButton = page.getByRole('button', {name: datum.label})
      const tooltipElement = page.getByText(datum.label, {exact: true})
      await expect.element(labelledButton).toHaveAttribute('aria-labelledby', tooltipElement.element().id)
      await expect.element(labelledButton).not.toHaveAttribute('aria-label')
    }
  })

  it('renders icon button with tooltip description', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label, icon, description}) => (
          <SegmentedControl.IconButton icon={icon} aria-label={label} description={description} key={label} />
        ))}
      </SegmentedControl>,
    )

    for (const datum of segmentData) {
      const labelledButton = page.getByRole('button', {name: datum.label})
      const tooltipElement = page.getByText(datum.description, {exact: true})
      await expect.element(labelledButton).toHaveAttribute('aria-describedby', tooltipElement.element().id)
      await expect.element(labelledButton).toHaveAccessibleName(datum.label)
      await expect.element(labelledButton).toHaveAttribute('aria-label', datum.label)
    }
  })

  it('calls onChange with index of clicked segment button', async () => {
    const handleChange = vi.fn()
    render(
      <SegmentedControl aria-label="File view" onChange={handleChange}>
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button selected={index === 0} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const buttonToClick = page.getByRole('button', {name: /Raw/})

    expect(handleChange).not.toHaveBeenCalled()
    await userEvent.click(buttonToClick)
    expect(handleChange).toHaveBeenCalledWith(1)
  })

  it('changes selection to the clicked segment even without onChange being passed', async () => {
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}) => (
          <SegmentedControl.Button key={label}>{label}</SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const buttonToClick = page.getByRole('button', {name: /Raw/})

    await expect.element(buttonToClick).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(buttonToClick)
    await expect.element(buttonToClick).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls segment button onClick if it is passed', async () => {
    const handleClick = vi.fn()
    render(
      <SegmentedControl aria-label="File view">
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button selected={index === 0} onClick={index === 1 ? handleClick : undefined} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const buttonToClick = page.getByRole('button', {name: /Raw/})

    expect(handleClick).not.toHaveBeenCalled()
    await userEvent.click(buttonToClick)
    expect(handleClick).toHaveBeenCalled()
  })

  it('calls onChange with index of clicked segment button when using the dropdown variant', async () => {
    const handleChange = vi.fn()
    render(
      <BaseStyles>
        <SegmentedControl aria-label="File view" onChange={handleChange} variant={{narrow: 'dropdown'}}>
          {segmentData.map(({label}, index) => (
            <SegmentedControl.Button selected={index === 0} key={label}>
              {label}
            </SegmentedControl.Button>
          ))}
        </SegmentedControl>
      </BaseStyles>,
    )
    const button = page.getByRole('button', {name: `${segmentData[0].label}, File view`})

    await userEvent.click(button)
    expect(handleChange).not.toHaveBeenCalled()
    await userEvent.click(page.getByRole('menuitemradio', {name: 'Raw'}))

    expect(handleChange).toHaveBeenCalledWith(1)
  })

  it('calls segment button onClick if it is passed when using the dropdown variant', async () => {
    const handleClick = vi.fn()
    render(
      <BaseStyles>
        <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}}>
          {segmentData.map(({label}, index) => (
            <SegmentedControl.Button selected={index === 0} key={label} onClick={handleClick}>
              {label}
            </SegmentedControl.Button>
          ))}
        </SegmentedControl>
      </BaseStyles>,
    )
    const button = page.getByRole('button', {name: `${segmentData[0].label}, File view`})

    await userEvent.click(button)
    expect(handleClick).not.toHaveBeenCalled()
    await userEvent.click(page.getByRole('menuitemradio', {name: 'Raw'}))

    expect(handleClick).toHaveBeenCalled()
  })

  it('renders the action as a labeled menu item after a divider in the dropdown', async () => {
    const handleAddView = vi.fn()
    render(
      <BaseStyles>
        <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}}>
          <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
          <SegmentedControl.Button>Raw</SegmentedControl.Button>
          <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={handleAddView} />
        </SegmentedControl>
      </BaseStyles>,
    )

    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))

    const menuAction = page.getByRole('menuitem', {name: 'Add view'})
    await expect.element(menuAction).toBeInTheDocument()
    const menuActionItem = menuAction.element().closest<HTMLElement>('[data-component="ActionList.Item"]')
    expect(menuActionItem?.previousElementSibling?.getAttribute('data-component')).toBe('ActionList.Divider')
    await expect.element(menuAction).toHaveAttribute('data-component', 'SegmentedControl.Action')

    await userEvent.click(menuAction)

    expect(handleAddView).toHaveBeenCalledExactlyOnceWith()
    await expect.element(page.getByRole('menu')).toBeInTheDocument()
  })

  it('renders a wrapped action slot in the dropdown', async () => {
    const handleAddView = vi.fn()
    const AddViewAction = asSlot(
      () => <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={handleAddView} />,
      SegmentedControl.Action,
    )
    render(
      <BaseStyles>
        <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}}>
          <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
          <AddViewAction />
        </SegmentedControl>
      </BaseStyles>,
    )

    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
    await userEvent.click(page.getByRole('menuitem', {name: 'Add view'}))

    expect(handleAddView).toHaveBeenCalledOnce()
  })

  it('applies responsive full-width attributes to the layout wrapper', async () => {
    render(
      <SegmentedControl aria-label="File view" fullWidth={{narrow: true, regular: false}}>
        <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
        <SegmentedControl.Action label="Add view" icon={PlusIcon} />
      </SegmentedControl>,
    )

    await expect
      .element(page.getByRole('list').element().parentElement)
      .toHaveAttribute('data-full-width-narrow', 'true')
    await expect
      .element(page.getByRole('list').element().parentElement)
      .toHaveAttribute('data-full-width-regular', 'false')
  })

  it('renders a small icon action button and calls its action', async () => {
    const handleAddView = vi.fn()
    render(
      <BaseStyles>
        <SegmentedControl aria-label="File view" size="small">
          <SegmentedControl.Button defaultSelected count={5}>
            All
          </SegmentedControl.Button>
          <SegmentedControl.Button count={3}>Active</SegmentedControl.Button>
          <SegmentedControl.Button count={10}>Review requests</SegmentedControl.Button>
          <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={handleAddView} />
        </SegmentedControl>
      </BaseStyles>,
    )

    const iconActionButton = page.getByRole('button', {name: 'Add view'})
    const {height, width} = getComputedStyle(iconActionButton.element())
    expect([height, width]).toEqual(['28px', '28px'])

    await expect
      .element(iconActionButton.element().parentElement?.closest<HTMLElement>('[data-component]') ?? null)
      .toHaveAttribute('data-component', 'SegmentedControl.Action')

    await userEvent.click(iconActionButton)

    expect(handleAddView).toHaveBeenCalledExactlyOnceWith()
  })

  it('keeps wrapped segment state and focus when a wrapped action mounts and unmounts', async () => {
    function WrappedParts() {
      const [clicks, setClicks] = useState(0)
      return (
        <>
          <SegmentedControl.Button onClick={() => setClicks(clicks + 1)}>{`Views ${clicks}`}</SegmentedControl.Button>
          {clicks % 2 === 1 && <SegmentedControl.Action label="Add view" icon={PlusIcon} />}
        </>
      )
    }

    const {container} = render(
      <SegmentedControl aria-label="File view" fullWidth>
        <WrappedParts />
      </SegmentedControl>,
    )
    const list = page.getByRole('list', {name: 'File view'}).element()
    expect(Array.from(container.children)).toEqual([list])
    await userEvent.click(page.getByRole('button', {name: 'Views 0'}))

    const action = page.getByRole('button', {name: 'Add view'})
    const nextView = page.getByRole('button', {name: 'Views 1'})
    await expect.element(action).toBeVisible()
    await expect.element(nextView).toHaveFocus()
    expect(action.element().getBoundingClientRect().top).toBe(list.getBoundingClientRect().top)
    await userEvent.click(nextView)
    await expect.element(action).not.toBeInTheDocument()
    await expect.element(page.getByRole('button', {name: 'Views 2'})).toHaveFocus()
    expect(Array.from(container.children)).toEqual([list])
  })

  it('disables the knob transition while the number of rendered segments changes', async () => {
    let animationFrameCallback: FrameRequestCallback | undefined
    const requestAnimationFrameSpy = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
      animationFrameCallback = callback
      return 1
    })
    const {rerender} = render(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button defaultSelected>All</SegmentedControl.Button>
        <SegmentedControl.Button>Active</SegmentedControl.Button>
        {false}
      </SegmentedControl>,
    )

    rerender(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button defaultSelected>All</SegmentedControl.Button>
        <SegmentedControl.Button>Active</SegmentedControl.Button>
        <SegmentedControl.Button>New view</SegmentedControl.Button>
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('list')).toHaveAttribute('data-disable-knob-transition', '')

    act(() => animationFrameCallback?.(0))

    await expect.element(page.getByRole('list')).not.toHaveAttribute('data-disable-knob-transition')
    requestAnimationFrameSpy.mockRestore()
  })

  it('supports deprecated leadingIcon prop for backward compatibility', async () => {
    render(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button leadingIcon={EyeIcon}>Preview</SegmentedControl.Button>
        <SegmentedControl.Button>Code</SegmentedControl.Button>
      </SegmentedControl>,
    )

    const button = page.getByText('Preview', {exact: true}).element().closest<HTMLElement>('button')
    if (!button) {
      throw new Error('Expected button')
    }
    await expect.element(button).toBeInTheDocument()
    // Verify the icon is rendered
    const icon = button.querySelector<SVGSVGElement>('svg')
    if (!icon) {
      throw new Error('Expected icon')
    }
    await expect.element(icon).toBeInTheDocument()
  })

  it('prioritizes leadingVisual over deprecated leadingIcon when both are provided', async () => {
    render(
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button
          leadingVisual={() => <EyeIcon aria-label="EyeIcon" />}
          leadingIcon={() => <FileCodeIcon aria-label="FileCodeIcon" />}
        >
          Preview
        </SegmentedControl.Button>
      </SegmentedControl>,
    )

    // Should find EyeIcon, not FileCodeIcon
    await expect.element(page.getByRole('img', {name: 'EyeIcon'})).toBeInTheDocument()
  })

  it('should warn the user if they neglect to specify a label for the segmented control', () => {
    const spy = vi.spyOn(globalThis.console, 'warn').mockImplementation(() => {})

    render(
      <SegmentedControl>
        {segmentData.map(({label, id}) => (
          <SegmentedControl.Button id={id} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('should include the visual text if the user specifies an aria-label', async () => {
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}}>
        {segmentData.map(({label}, index) => (
          <SegmentedControl.Button selected={index === 2} key={label}>
            {label}
          </SegmentedControl.Button>
        ))}
      </SegmentedControl>,
    )

    const menuButton = page.getByLabelText('Blame, File view')
    await expect.element(menuButton).toBeInTheDocument()
  })
})

function PreviewSegment() {
  return (
    <SegmentedControl.Button value="preview" defaultSelected leadingVisual={EyeIcon}>
      Preview
    </SegmentedControl.Button>
  )
}

function RawSegment({disabled}: {disabled?: boolean}) {
  return (
    <SegmentedControl.Button
      value="raw"
      disabled={disabled}
      render={props => (
        <Tooltip text="Shows unformatted content">
          <button type="button" {...props} />
        </Tooltip>
      )}
    >
      Raw
    </SegmentedControl.Button>
  )
}

describe('SegmentedControl parts', () => {
  it('registers wrapped parts in list order and reuses their metadata in the dropdown', async () => {
    const onChange = vi.fn()
    const onAction = vi.fn()

    function WrappedAction() {
      return <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={onAction} />
    }

    await page.viewport(1200, 800)
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}} onChange={onChange}>
        <PreviewSegment />
        <>
          <SegmentedControl.Divider />
          <RawSegment />
        </>
        <WrappedAction />
      </SegmentedControl>,
    )
    const list = page.getByRole('list', {name: 'File view'})
    const raw = page.getByRole('button', {name: 'Raw'})
    await expect.element(raw).toHaveAccessibleDescription('Shows unformatted content')
    expect(Array.from(list.element().children, item => item.tagName)).toEqual(['LI', 'LI', 'LI'])
    await userEvent.tab()
    await userEvent.tab()
    await expect.element(raw).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect.element(raw).toHaveAttribute('aria-pressed', 'true')

    await page.viewport(420, 800)
    await userEvent.click(page.getByRole('button', {name: 'Raw, File view'}))
    await expect.element(page.getByRole('menuitemradio', {name: 'Raw'})).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(page.getByRole('menuitemradio', {name: 'Preview'}))
    expect(onChange.mock.calls).toEqual([[1], [0]])

    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
    await userEvent.click(page.getByRole('menuitem', {name: 'Add view'}))
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('respects explicit selected={false} across wrapped segments', async () => {
    function WrappedOption() {
      return (
        <SegmentedControl.Button selected={false} defaultSelected={false}>
          Option
        </SegmentedControl.Button>
      )
    }

    render(
      <SegmentedControl aria-label="Options">
        <WrappedOption />
      </SegmentedControl>,
    )

    await expect.element(page.getByRole('button', {name: 'Option'})).toHaveAttribute('aria-pressed', 'false')
  })

  it('keeps selection by value and reports the current DOM index after reordering', async () => {
    const onChange = vi.fn()
    const onValueChange = vi.fn()

    function Example() {
      const [order, setOrder] = useState(['Preview', 'Raw'])
      return (
        <>
          <button type="button" onClick={() => setOrder(previous => [...previous].reverse())}>
            Reverse
          </button>
          <SegmentedControl aria-label="File view" defaultValue="Raw" onChange={onChange} onValueChange={onValueChange}>
            {order.map(label => (
              <SegmentedControl.Button key={label} value={label}>
                {label}
              </SegmentedControl.Button>
            ))}
          </SegmentedControl>
        </>
      )
    }

    render(<Example />)
    const raw = page.getByRole('button', {name: 'Raw'})
    await userEvent.click(page.getByRole('button', {name: 'Reverse'}))
    await expect.element(raw).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(page.getByRole('button', {name: 'Preview'}))
    expect(onChange).toHaveBeenCalledWith(1)
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({value: 'Preview', index: 1, reason: 'item-press', event: expect.anything()}),
    )
    await expect.element(raw).toHaveAttribute('aria-pressed', 'false')
  })

  it('does not change uncontrolled selection when defaultValue or defaultSelected changes', async () => {
    const byValue = (defaultValue: string) => (
      <SegmentedControl aria-label="File view" defaultValue={defaultValue}>
        <SegmentedControl.Button value="preview">Preview</SegmentedControl.Button>
        <SegmentedControl.Button value="raw">Raw</SegmentedControl.Button>
      </SegmentedControl>
    )
    const {rerender, unmount} = render(byValue('raw'))
    rerender(byValue('preview'))
    await expect.element(page.getByRole('button', {name: 'Raw'})).toHaveAttribute('aria-pressed', 'true')
    unmount()

    const byFlag = (rawDefault: boolean) => (
      <SegmentedControl aria-label="File view">
        <SegmentedControl.Button defaultSelected={!rawDefault}>Preview</SegmentedControl.Button>
        <SegmentedControl.Button defaultSelected={rawDefault}>Raw</SegmentedControl.Button>
      </SegmentedControl>
    )
    const {rerender: rerenderFlag} = render(byFlag(true))
    rerenderFlag(byFlag(false))
    await expect.element(page.getByRole('button', {name: 'Raw'})).toHaveAttribute('aria-pressed', 'true')
    await expect.element(page.getByRole('button', {name: 'Preview'})).toHaveAttribute('aria-pressed', 'false')
  })

  it('preserves link targets in the responsive dropdown', async () => {
    const onChange = vi.fn()
    const onClick = vi.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault())
    await page.viewport(420, 800)
    render(
      <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}} onChange={onChange}>
        <PreviewSegment />
        <SegmentedControl.Button as="a" href="#raw" target="_self" rel="nofollow" onClick={onClick}>
          Raw
        </SegmentedControl.Button>
        <SegmentedControl.IconButton
          aria-label="Blame"
          icon={EyeIcon}
          disabled
          render={<a href="#blame" aria-label="Blame" />}
          onClick={onClick}
        />
      </SegmentedControl>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
    const raw = page.getByRole('menuitemradio', {name: 'Raw'})
    expect(raw.element()).toBeInstanceOf(HTMLAnchorElement)
    await expect.element(raw).toHaveAttribute('href', '#raw')
    await expect.element(raw).toHaveAttribute('target', '_self')
    await expect.element(raw).toHaveAttribute('rel', 'nofollow')
    const blame = page.getByRole('menuitemradio', {name: 'Blame'})
    await expect.element(blame).toHaveAttribute('href', '#blame')
    await expect.element(blame).toHaveAttribute('aria-disabled', 'true')
    expect(fireEvent.click(blame.element())).toBe(false)
    expect(onClick).not.toHaveBeenCalled()
    act(() => raw.element().focus())
    await userEvent.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledOnce()
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1)
    await expect.element(raw).toHaveAttribute('aria-checked', 'true')
  })

  it('can cancel value selection and does not activate disabled dropdown segments', async () => {
    const onChange = vi.fn()
    const onValueChange = vi.fn<NonNullable<React.ComponentProps<typeof SegmentedControl>['onValueChange']>>(details =>
      details.cancel(),
    )
    await page.viewport(420, 800)
    render(
      <SegmentedControl
        aria-label="File view"
        value="preview"
        render={(props, state) => <ul {...props} data-index={state.selectedIndex} />}
        variant={{narrow: 'dropdown'}}
        onChange={onChange}
        onValueChange={onValueChange}
      >
        <PreviewSegment />
        <RawSegment disabled />
        <SegmentedControl.Button value="blame">Blame</SegmentedControl.Button>
      </SegmentedControl>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
    const raw = page.getByRole('menuitemradio', {name: 'Raw'})
    await expect.element(raw).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(raw.element())
    expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.click(page.getByRole('menuitemradio', {name: 'Blame'}))
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(onChange).not.toHaveBeenCalled()
    await expect.element(page.getByRole('list', {includeHidden: true})).toHaveAttribute('data-index', '0')
    await expect.element(page.getByRole('button', {name: 'Preview, File view'})).toBeVisible()
  })

  it('merges element refs, styles, classes, and handlers in Primer-first order', async () => {
    const listRef = createRef<HTMLUListElement>()
    const targetListRef = createRef<HTMLUListElement>()
    const buttonRef = createRef<HTMLButtonElement>()
    const targetButtonRef = createRef<HTMLButtonElement>()
    const calls: string[] = []
    let shouldCancel = false
    render(
      <SegmentedControl
        aria-label="File view"
        ref={listRef}
        className="list-part"
        render={<ul ref={targetListRef} className="list-target" aria-label="Display mode" />}
        onChange={() => calls.push('change')}
      >
        <PreviewSegment />
        <SegmentedControl.Button
          ref={buttonRef}
          className="button-part"
          style={{color: 'blue', fontWeight: 600}}
          onClick={event => {
            calls.push('part')
            if (shouldCancel) event.preventDefault()
          }}
          render={
            <button
              type="button"
              ref={targetButtonRef}
              className="button-target"
              style={{color: 'red'}}
              onClick={() => calls.push('target')}
            />
          }
        >
          Raw
        </SegmentedControl.Button>
      </SegmentedControl>,
    )
    const list = page.getByRole('list', {name: 'Display mode'})
    const raw = page.getByRole('button', {name: 'Raw'})
    expect(listRef.current).toBe(list.element())
    expect(targetListRef.current).toBe(list.element())
    expect(buttonRef.current).toBe(raw.element())
    expect(targetButtonRef.current).toBe(raw.element())
    await expect.element(list).toHaveAttribute('data-component', 'SegmentedControl')
    expect(list.element().className).toMatch(/list-part list-target$/)
    expect(raw.element().className).toMatch(/button-part button-target$/)
    expect(buttonRef.current?.style.color).toBe('red')
    expect(buttonRef.current?.style.fontWeight).toBe('600')
    await userEvent.click(raw)
    expect(calls).toEqual(['change', 'part', 'target'])
    await expect.element(raw).toHaveAttribute('aria-pressed', 'true')
    calls.length = 0
    shouldCancel = true
    await userEvent.click(raw)
    expect(calls).toEqual(['change', 'part'])

    const preview = page.getByRole('button', {name: 'Preview'})
    await userEvent.tab({shift: true})
    expect(preview.element()).toHaveFocus()
    await userEvent.keyboard(' ')
    await expect.element(preview).toHaveAttribute('aria-pressed', 'true')
    expect(preview.element()).toHaveFocus()
  })

  it('preserves list items when composing links, icon buttons, dividers, and actions', async () => {
    const rootRef = createRef<HTMLOListElement>()
    const linkRef = createRef<HTMLAnchorElement>()
    const iconRef = createRef<HTMLButtonElement>()
    const dividerRef = createRef<HTMLLIElement>()
    const actionRef = createRef<HTMLButtonElement>()
    const TargetLink = forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<'a'>>(
      ({children, ...props}, ref) => (
        <a {...props} ref={ref}>
          {children}
        </a>
      ),
    )
    render(
      <SegmentedControl as="ol" ref={rootRef} aria-label="File view" defaultValue="preview">
        <SegmentedControl.Button as="a" href="#preview" value="preview" ref={linkRef}>
          Preview
        </SegmentedControl.Button>
        <SegmentedControl.Button as={TargetLink} href="#raw" value="raw" aria-current="page">
          Raw
        </SegmentedControl.Button>
        <SegmentedControl.Divider render={<li ref={dividerRef} />} />
        <SegmentedControl.IconButton
          aria-label="Blame"
          icon={EyeIcon}
          value="blame"
          render={(props, {selected}) => <button type="button" {...props} data-active={selected} />}
          ref={iconRef}
        />
        <SegmentedControl.Action label="Add view" icon={PlusIcon} render={<button type="button" ref={actionRef} />} />
      </SegmentedControl>,
    )
    const preview = page.getByRole('link', {name: 'Preview'})
    const blame = page.getByRole('button', {name: 'Blame'})
    await expect.element(preview).toHaveAttribute('aria-current', 'true')
    await expect.element(preview).not.toHaveAttribute('aria-pressed')
    expect(linkRef.current).toBe(preview.element())
    expect(iconRef.current).toBe(blame.element())
    expect(dividerRef.current?.parentElement).toBe(rootRef.current)
    expect(actionRef.current).toBe(page.getByRole('button', {name: 'Add view'}).element())
    expect(Array.from(rootRef.current?.children ?? [], item => item.tagName)).toEqual(['LI', 'LI', 'LI', 'LI'])
    await userEvent.click(blame)
    await expect.element(blame).toHaveAttribute('data-active', 'true')
    await expect.element(preview).not.toHaveAttribute('aria-current')
  })

  it('uses the render target when as is also supplied at runtime', () => {
    render(
      // @ts-expect-error as and render are mutually exclusive
      <SegmentedControl aria-label="File view" as="ul" render={<ol />} />,
    )
    expect(page.getByRole('list', {name: 'File view'}).element().tagName).toBe('OL')
  })

  it('rejects invalid render targets', () => {
    withExpectedConsoleError(() => {
      expect(() =>
        // @ts-expect-error render requires a React element or function
        render(<SegmentedControl aria-label="File view" render="ul" />),
      ).toThrow('SegmentedControl `render` must be a React element or a render function.')
    })
    withExpectedConsoleError(() => {
      expect(() => render(<SegmentedControl aria-label="File view" render={<></>} />)).toThrow(
        'SegmentedControl needs an element that accepts props and a ref.',
      )
    })
  })

  it('renders selected composed segments and a direct action during SSR before dropdown enhancement', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    let html: string
    try {
      html = renderToString(
        <SegmentedControl aria-label="File view" defaultValue="raw" variant={{narrow: 'dropdown'}}>
          <SegmentedControl.Button as="a" href="#raw" value="raw">
            Raw
          </SegmentedControl.Button>
          <SegmentedControl.Action label="Add view" icon={PlusIcon} />
        </SegmentedControl>,
      )
    } finally {
      error.mockRestore()
    }
    expect(html).toMatch(/<a\b(?=[^>]*aria-current="true")(?=[^>]*href="#raw")[^>]*>/)
    const markup = new DOMParser().parseFromString(html, 'text/html')
    const action = markup.querySelector('[data-component="SegmentedControl.Action"] button')
    expect(markup.getElementById(action?.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Add view')
    expect(html).not.toContain('data-dropdown-ready')
  })
})
