import preview from '../../.storybook/preview'
import {within, userEvent, expect} from 'storybook/test'
import {overflowTemplateComponent as OverflowTemplateComponent} from './UnderlineNav.features.stories'

const meta = preview.meta({
  title: 'Components/UnderlineNav/Interactions',
})

const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms))

const selectAMenuItemPlay = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const canvas = within(canvasElement)
  canvasElement.style.width = '800px'

  await delay(1000)

  const moreBtn = canvas.getByRole('button', {name: 'More items'})
  userEvent.hover(moreBtn)

  await delay()
  userEvent.click(moreBtn)

  await delay()
  let menuItem = canvas.getByRole('link', {name: 'Settings (10)'})
  userEvent.click(menuItem)
  expect(moreBtn).toHaveFocus()

  await delay()
  menuItem = canvas.getByRole('link', {name: 'Settings (10)'})
  expect(menuItem).toHaveAttribute('aria-current', 'page')

  const lastListItem = canvas.getByRole('list').children[5]
  const menuListItem = canvas.getByText('Settings').closest('li') as HTMLLIElement
  // expect Settings be the last element on the list.
  expect(lastListItem).toEqual(menuListItem)
}

export const KeyboardNavigation = meta.story({
  name: 'KeyboardNavigation',
  render: () => <OverflowTemplateComponent initialSelectedIndex={1} />,
  play: async ({canvasElement}: {canvasElement: HTMLElement}) => {
    const canvas = within(canvasElement)
    canvasElement.style.width = '800px'

    await delay(1000)

    // Code
    const firstItem = canvas.getByRole('link', {name: 'Code'})
    firstItem.focus()

    // Issues
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Issues')

    // Pull Requests
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Pull Requests')

    // Discussions
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Discussions')

    // Actions
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Actions')

    // Projects
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Projects')

    // More
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('More')

    // Click to open menu
    await delay()
    userEvent.click(document.activeElement as Element)

    // Insights
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Insights')

    // Settings
    await delay()
    userEvent.tab()
    expect(document.activeElement).toHaveTextContent('Settings')

    // Click to navigate
    await delay()
    const menuItem = canvas.getByRole('link', {name: 'Settings (10)'})
    userEvent.click(menuItem)

    await delay()

    const lastListItem = canvas.getByRole('list').children[5]
    const menuListItem = canvas.getByText('Settings').closest('li') as HTMLLIElement

    // expect Settings be the last element on the list.
    expect(lastListItem).toEqual(menuListItem)

    // Settings
    userEvent.tab({shift: true})

    // Actions
    await delay()
    userEvent.tab({shift: true})

    // Discussions
    await delay()
    userEvent.tab({shift: true})

    // Pull Requests
    await delay()
    userEvent.tab({shift: true})
    expect(document.activeElement).toHaveTextContent('Pull Requests')
  },
})

export const SelectAMenuItem = meta.story({
  name: 'SelectAMenuItem',
  render: () => <OverflowTemplateComponent initialSelectedIndex={1} />,
  play: selectAMenuItemPlay,
})
