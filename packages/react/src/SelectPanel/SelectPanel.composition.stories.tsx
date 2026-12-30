import React from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, userEvent, waitFor, within} from 'storybook/test'
import {SelectPanel} from './SelectPanel'
import {FeatureFlags} from '../FeatureFlags'
import {Button} from '../Button'

export default {
  title: 'Components/SelectPanel/Composition',
  component: SelectPanel.Root,
} satisfies Meta<typeof SelectPanel.Root>

type Story = StoryObj<typeof SelectPanel.Root>

export const CustomLayout: Story = {
  render: () => (
    <SelectPanel.Root selectionMode="multiple">
      <SelectPanel.Trigger>Choose fruit</SelectPanel.Trigger>
      <SelectPanel.Overlay>
        <SelectPanel.Content>
          <SelectPanel.Header>
            <SelectPanel.Title as="h2">Fruit</SelectPanel.Title>
            <SelectPanel.CloseButton />
          </SelectPanel.Header>
          <SelectPanel.Description>Choose your favorites.</SelectPanel.Description>
          <SelectPanel.SearchInput aria-label="Filter fruit" />
          <SelectPanel.List>
            <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
            <SelectPanel.Item value="orange">Orange</SelectPanel.Item>
          </SelectPanel.List>
          <SelectPanel.Footer>Selections stay open until you close the panel.</SelectPanel.Footer>
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    const previousOverflow = canvasElement.ownerDocument.body.style.overflow
    await userEvent.click(canvas.getByRole('button', {name: 'Choose fruit'}))
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await body.findByRole('option', {name: 'Apple'}))
    await expect(canvasElement.ownerDocument.body.style.overflow).toBe(previousOverflow)
    await expect(body.getByRole('option', {name: 'Apple'})).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(body.getByRole('button', {name: 'Close'}))
    await expect(canvas.getByRole('button', {name: 'Choose fruit'})).toHaveAttribute('aria-expanded', 'false')
    await expect(canvasElement.ownerDocument.body.style.overflow).toBe(previousOverflow)
  },
}

export const RovingFocus: Story = {
  render: () => (
    <SelectPanel.Root focusStrategy="roving">
      <SelectPanel.Trigger>Choose a color</SelectPanel.Trigger>
      <SelectPanel.Overlay overlayProps={{'aria-label': 'Colors'}}>
        <SelectPanel.CloseButton />
        <SelectPanel.SearchInput aria-label="Filter colors" />
        <SelectPanel.List aria-label="Colors">
          <SelectPanel.Item value="red">Red</SelectPanel.Item>
          <SelectPanel.Item value="blue">Blue</SelectPanel.Item>
        </SelectPanel.List>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  ),
}

export const ExternalOpener: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'An ordinary button opens a controlled modal without a Trigger, anchor ref, or return-focus ref. Escape and Save return focus to that button.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = React.useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open label picker</Button>
        <SelectPanel.Root open={open} onOpenChange={setOpen} selectionMode="multiple">
          <SelectPanel.Overlay variant={{regular: 'modal'}}>
            <SelectPanel.Header>
              <SelectPanel.Title>Choose labels</SelectPanel.Title>
              <SelectPanel.CloseButton />
            </SelectPanel.Header>
            <SelectPanel.SearchInput aria-label="Filter labels" />
            <SelectPanel.List aria-label="Labels">
              <SelectPanel.Item value="bug">Bug</SelectPanel.Item>
              <SelectPanel.Item value="enhancement">Enhancement</SelectPanel.Item>
            </SelectPanel.List>
            <SelectPanel.Footer>
              <Button onClick={() => setOpen(false)}>Save</Button>
            </SelectPanel.Footer>
          </SelectPanel.Overlay>
        </SelectPanel.Root>
      </>
    )
  },
  play: async ({canvas, userEvent}) => {
    const opener = canvas.getByRole('button', {name: 'Open label picker'})
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(opener).toHaveFocus())
  },
}

export const InitiallyOpenModal: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A modal mounted already open focuses a custom control using a single initialFocusRef. Tab and Shift+Tab stay inside the modal without waiting for the portal to mount.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = React.useState(true)
    const initialFocusRef = React.useRef<HTMLInputElement>(null)
    return (
      <>
        <Button>Outside picker</Button>
        <SelectPanel.Root open={open} onOpenChange={setOpen} selectionMode="multiple">
          <SelectPanel.Overlay variant={{regular: 'modal'}} focusTrapSettings={{initialFocusRef}}>
            <SelectPanel.Header>
              <SelectPanel.Title>Update labels</SelectPanel.Title>
              <SelectPanel.CloseButton />
            </SelectPanel.Header>
            <div>
              <label>
                Reason for change
                <input ref={initialFocusRef} />
              </label>
            </div>
            <SelectPanel.List aria-label="Labels">
              <SelectPanel.Item value="bug">Bug</SelectPanel.Item>
              <SelectPanel.Item value="enhancement">Enhancement</SelectPanel.Item>
            </SelectPanel.List>
            <SelectPanel.Footer>
              <Button onClick={() => setOpen(false)}>Save</Button>
            </SelectPanel.Footer>
          </SelectPanel.Overlay>
        </SelectPanel.Root>
      </>
    )
  },
  play: async ({canvasElement, userEvent}) => {
    const document = canvasElement.ownerDocument
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Reason for change'))
    const dialog = document.activeElement?.closest('[role="dialog"]')
    await expect(dialog).toBeInTheDocument()
    for (let index = 0; index < 5; index++) {
      await userEvent.tab()
      await expect(dialog?.contains(document.activeElement)).toBe(true)
    }
  },
}

export const LegacyMessage: Story = {
  render: () => (
    <FeatureFlags flags={{primer_react_select_panel_composable_adapter: false}}>
      <SelectPanel.Message variant="warning" title="Some results are unavailable">
        Try another query.
      </SelectPanel.Message>
    </FeatureFlags>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The default message keeps its legacy markup and does not announce itself automatically.',
      },
    },
  },
}

export const ComposableMessage: Story = {
  render: () => (
    <FeatureFlags flags={{primer_react_select_panel_composable_adapter: true}}>
      <SelectPanel.Message variant="warning" title="Some results are unavailable">
        Try another query.
      </SelectPanel.Message>
      <SelectPanel.Message size="inline" variant="warning">
        Some results could not be loaded.
      </SelectPanel.Message>
    </FeatureFlags>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Enable primer_react_select_panel_composable_adapter to opt into automatic polite announcements and the compact inline layout.',
      },
    },
  },
}
