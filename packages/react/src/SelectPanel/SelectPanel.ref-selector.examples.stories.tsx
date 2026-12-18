import preview from '../../.storybook/preview'
import {expect, fn, waitFor} from 'storybook/test'
import {RefSelectorExample} from './virtualization/RefSelectorExample'

const meta = preview.meta({
  title: 'Components/SelectPanel/Examples/RefSelector',
  component: RefSelectorExample,
  args: {onSelectedChange: fn()},
})

export const ConsumerOwnedVirtualization = meta.story({
  parameters: {
    docs: {
      description: {
        story:
          'A public-API-only, consumer-owned virtualizer with 1,000 variable-height refs per tab. Search sits above the tabs; only the active list is mounted. Primer owns navigation, activation and focus; the example owns filtering, row measurement, scrolling and pinning. This is not a production RefSelector implementation.',
      },
    },
  },
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Choose a ref (0)'}))
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')
    await waitFor(() => expect(input).toHaveFocus())
    await userEvent.keyboard('{End}{Enter}')
    await waitFor(() => {
      expect(input).toHaveFocus()
      expect(document.getElementById(input?.getAttribute('aria-activedescendant') ?? '')).toHaveTextContent(
        'release-998',
      )
      expect(args.onSelectedChange).toHaveBeenCalledTimes(1)
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([998])
      expect(document.querySelectorAll('[role="option"]').length).toBeLessThan(30)
    })
  },
})

export const Roving = meta.story({
  args: {focusStrategy: 'roving'},
  play: async ({canvas, userEvent, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Choose a ref (0)'}))
    await waitFor(() => expect(document.querySelector('input')).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}{End}{Enter}')
    await waitFor(() => {
      expect(document.activeElement).toHaveTextContent('release-998')
      expect(args.onSelectedChange).toHaveBeenCalledTimes(1)
      expect(args.onSelectedChange).toHaveBeenLastCalledWith([998])
    })
  },
})
