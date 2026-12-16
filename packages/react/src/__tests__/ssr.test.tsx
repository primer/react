/**
 * Tests that run in a real server environment, where there is no `document`.
 * @vitest-environment node
 */
import {describe, expect, it} from 'vitest'
import {renderToString} from 'react-dom/server'
import Portal from '../Portal'
import Breadcrumbs from '../Breadcrumbs'
import {Dialog} from '../Dialog/Dialog'
import TextInput from '../TextInput/TextInputRollout'
import {FeatureFlags} from '../FeatureFlags'
import FormControl from '../FormControl'
import {TextInput as TextInputParts} from '../experimental/TextInput'
import {SearchIcon, XIcon} from '@primer/octicons-react'

describe('server rendering', () => {
  it('has no DOM available', () => {
    expect(typeof document).toEqual('undefined')
  })

  it('renders Portal without touching the DOM', () => {
    // React's server renderer throws when it encounters a portal, so `Portal` must
    // render nothing, and must not create its host element, while server rendering.
    expect(renderToString(<Portal>portal content</Portal>)).toEqual('')
  })

  it('renders the Breadcrumbs overflow menu without layout', () => {
    // At most four crumbs are shown, so the server markup is collapsed before hydration.
    const html = renderToString(
      <Breadcrumbs overflow="menu">
        {['a', 'b', 'c', 'd', 'e', 'f'].map(label => (
          <Breadcrumbs.Item key={label} href="#">
            {label}
          </Breadcrumbs.Item>
        ))}
      </Breadcrumbs>,
    )
    expect(html.match(/<a /g)).toHaveLength(4)
    expect(html).toContain('2 more breadcrumb items')
  })

  it('renders a hidden Breadcrumbs overflow menu for the pre-hydration narrow rule', () => {
    const html = renderToString(
      <Breadcrumbs overflow="menu">
        {['a', 'b', 'c'].map(label => (
          <Breadcrumbs.Item key={label} href="#">
            {label}
          </Breadcrumbs.Item>
        ))}
      </Breadcrumbs>,
    )
    expect(html).toMatch(/<li[^>]*data-overflow-menu=""[^>]*hidden=""/)
    expect(html).toContain('data-narrow-collapse')
    expect(html).not.toContain('data-hydrated')
  })

  it('renders Dialog without reading the focused element', () => {
    expect(() => renderToString(<Dialog onClose={() => {}}>content</Dialog>)).not.toThrow()
  })

  it('renders configured TextInput markup identically with the parts flag', () => {
    // Number React 18 and 19 server IDs by first appearance to preserve references across tree depths.
    const numberIds = (html: string) => {
      const ids = new Map<string, number>()
      return html.replace(/:R\w*:|_R_\w+_/g, id => {
        if (!ids.has(id)) ids.set(id, ids.size)
        return `:id${ids.get(id)}:`
      })
    }
    const render = (flag: boolean) =>
      numberIds(
        renderToString(
          <FeatureFlags flags={{primer_react_text_input_parts: flag}}>
            <TextInput type="text" aria-label="Search" placeholder="Search" autoFocus defaultValue="a" />
            <TextInput aria-label="Name" id="name" aria-describedby="hint" placeholder="Name" required disabled />
            <TextInput
              id="query"
              aria-label="Query"
              leadingVisual={SearchIcon}
              trailingAction={<TextInput.Action icon={XIcon} aria-label="Clear" />}
              validationStatus="error"
              characterLimit={10}
              loading
              size="small"
              contrast
              monospace
              block
              className="custom"
            />
          </FeatureFlags>,
        ),
      )
    expect(render(true)).toEqual(render(false))
  })

  it('renders a composed custom editor with its FormControl label', () => {
    const html = renderToString(
      <FormControl>
        <FormControl.Label>Query</FormControl.Label>
        <TextInputParts.Root>
          <TextInputParts.InputGroup>
            <TextInputParts.Input as="div" role="textbox" contentEditable />
          </TextInputParts.InputGroup>
        </TextInputParts.Root>
      </FormControl>,
    )
    const labelId = html.match(/<label[^>]* id="([^"]+)"/)?.[1]
    expect(labelId).toBeDefined()
    const editor = html.match(/<div[^>]*role="textbox"[^>]*>/)?.[0]
    expect(editor).toContain(`aria-labelledby="${labelId}"`)
  })

  it.each([
    ['Root', {defaultValue: 'query'}, {}],
    ['Input', {}, {defaultValue: 'query'}],
    ['Input over Root', {defaultValue: 'q'}, {defaultValue: 'query'}],
  ])('counts the value from %s in a composed field', (_owner, rootProps, inputProps) => {
    const html = renderToString(
      <TextInputParts.Root characterLimit={3} {...rootProps}>
        <TextInputParts.InputGroup>
          <TextInputParts.Input aria-label="Query" {...inputProps} />
        </TextInputParts.InputGroup>
        <TextInputParts.CharacterCounter />
      </TextInputParts.Root>,
    )
    expect(html).toContain('2 characters over')
    expect(html).toContain('aria-invalid="true"')
  })

  it('renders composed layout and descriptions on the server', () => {
    const html = renderToString(
      <TextInputParts.Root characterLimit={10}>
        <TextInputParts.InputGroup>
          <TextInputParts.LeadingVisual id="leading">Find</TextInputParts.LeadingVisual>
          <TextInputParts.Input aria-label="Find" />
          <TextInputParts.TrailingAction icon={XIcon} aria-label="Previous" />
          <TextInputParts.TrailingAction icon={XIcon} aria-label="Next" />
        </TextInputParts.InputGroup>
        <TextInputParts.CharacterCounter />
      </TextInputParts.Root>,
    )
    const group = html.match(/<span[^>]*data-component="TextInput.InputGroup"[^>]*>/)?.[0]
    expect(group).toContain('data-leading-visual="true"')
    expect(group).toContain('data-trailing-action="true"')
    const describedBy = html.match(/<input[^>]*aria-describedby="([^"]*)"/)?.[1].split(' ')
    expect(describedBy).toContain('leading')
    const counterId = html.match(/id="([^"]*)"[^>]*>You can enter up to/)?.[1]
    expect(describedBy).toContain(counterId)
  })

  it('finds parts inside an InputGroup render element', () => {
    const html = renderToString(
      <TextInputParts.Root loading loaderText="Searching">
        <TextInputParts.InputGroup
          render={
            <div>
              <TextInputParts.Input aria-label="Find" />
              <TextInputParts.TrailingVisual id="count">3 of 12</TextInputParts.TrailingVisual>
            </div>
          }
        />
      </TextInputParts.Root>,
    )
    expect(html.match(/<div[^>]*data-component="TextInput.InputGroup"[^>]*>/)?.[0]).toContain(
      'data-trailing-visual="true"',
    )
    const [visualId, loadingId] = html.match(/<input[^>]*aria-describedby="([^"]*)"/)?.[1].split(' ') ?? []
    expect(visualId).toBe('count')
    expect(html).toMatch(new RegExp(`id="${loadingId}"[^>]*>Searching<`))
    expect(html).toContain('3 of 12')
  })
})
