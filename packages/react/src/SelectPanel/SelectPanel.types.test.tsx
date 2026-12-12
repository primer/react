import React from 'react'
import {SelectPanel} from './SelectPanel'
import type {SelectPanelRootProps} from '../experimental'

export function shouldAcceptCallWithNoProps() {
  return (
    <SelectPanel
      placeholderText=""
      open={false}
      onOpenChange={() => null}
      items={[]}
      selected={[]}
      onSelectedChange={() => null}
      onFilterChange={() => null}
    />
  )
}

export function shouldAcceptDOMPropsOnOverlay() {
  return (
    <SelectPanel
      placeholderText=""
      open={false}
      onOpenChange={() => null}
      items={[]}
      selected={[]}
      onSelectedChange={() => null}
      onFilterChange={() => null}
      overlayProps={{onMouseDown: () => null}}
    />
  )
}

export function acceptsCoreParts(props: SelectPanelRootProps) {
  const inputRef = React.createRef<HTMLInputElement>()
  const listRef = React.createRef<HTMLUListElement>()
  return (
    <SelectPanel.Root {...props}>
      <SelectPanel.Trigger>Choose</SelectPanel.Trigger>
      <SelectPanel.Overlay overlayProps={{'aria-label': 'Options'}}>
        <SelectPanel.Content>
          <SelectPanel.Title as="h3">Options</SelectPanel.Title>
          <SelectPanel.SearchInput ref={inputRef} />
          <SelectPanel.List ref={listRef}>
            <SelectPanel.Item value={1}>One</SelectPanel.Item>
          </SelectPanel.List>
          <SelectPanel.CloseButton />
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  )
}

export function rejectsCompetingSelection() {
  return (
    // @ts-expect-error The root owns selection.
    <SelectPanel.Item value="one" selected>
      One
    </SelectPanel.Item>
  )
}

export function rejectsCompetingQuery() {
  // @ts-expect-error The root owns query state.
  return <SelectPanel.SearchInput value="query" />
}

export function rejectsRecordValues() {
  // @ts-expect-error Composition uses stable values, not configured records.
  return <SelectPanel.Root selected={[{id: 1}]} />
}

const CustomSection = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'section'> & {name: string}>(
  ({name, ...props}, ref) => <section {...props} ref={ref} aria-label={name} />,
)

export function acceptsAlternateElementsAndCustomProps() {
  return (
    <>
      <SelectPanel.Content as="section" ref={React.createRef<HTMLElement>()} />
      <SelectPanel.Content as={CustomSection} name="Details" ref={React.createRef<HTMLElement>()} />
      <SelectPanel.Trigger
        as="a"
        href="/fruit"
        ref={React.createRef<HTMLAnchorElement>()}
        onClick={event => {
          const anchor: HTMLAnchorElement = event.currentTarget
          anchor.focus()
        }}
      />
      <SelectPanel.List as="ol" start={2} ref={React.createRef<HTMLOListElement>()} />
      <SelectPanel.Title as="h3" ref={React.createRef<HTMLHeadingElement>()} />
      <SelectPanel.SearchInput
        as="input"
        ref={React.createRef<HTMLInputElement>()}
        onChange={event => {
          const input: HTMLInputElement = event.currentTarget
          input.focus()
        }}
      />
    </>
  )
}

export function rejectsMissingCustomProps() {
  // @ts-expect-error Custom component props are required.
  return <SelectPanel.Content as={CustomSection} />
}

export function rejectsIncorrectAlternateRef() {
  // @ts-expect-error An anchor requires an anchor ref.
  return <SelectPanel.Trigger as="a" ref={React.createRef<HTMLButtonElement>()} />
}

export function rejectsIncorrectDefaultRef() {
  // @ts-expect-error The default trigger is a button.
  return <SelectPanel.Trigger ref={React.createRef<HTMLAnchorElement>()} />
}

export function rejectsBothRenderingOptions() {
  // @ts-expect-error as and render are mutually exclusive.
  return <SelectPanel.Trigger as="button" render={<button type="button" />} />
}

export function rejectsRenderedRoot() {
  // @ts-expect-error Root provides context without rendering an element.
  return <SelectPanel.Root render={<div />} />
}

export function acceptsRenderStateAndCallbackObjects() {
  return (
    <SelectPanel.Root
      onOpenChange={({open, reason, event, cancel}) => {
        if (!open && reason === 'escape-key' && event) cancel()
      }}
      onSelectedChange={({selected, cancel}) => {
        if (selected.length > 2) cancel()
      }}
      onFilterChange={({value, event}) => {
        event?.target.focus()
        value.toLowerCase()
      }}
    >
      <SelectPanel.Trigger
        render={(props, {open, disabled}) => (
          <button type="button" {...props} disabled={disabled}>
            {open ? 'Close' : 'Open'}
          </button>
        )}
      />
      <SelectPanel.Item value="one" render={(props, {selected}) => <li {...props} data-selected={selected} />} />
    </SelectPanel.Root>
  )
}

export function rejectsOldCallbackSignature() {
  // @ts-expect-error The new Root callback receives a change object.
  return <SelectPanel.Root onOpenChange={(open: boolean) => open} />
}
