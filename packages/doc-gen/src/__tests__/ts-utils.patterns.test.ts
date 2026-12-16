import path from 'path'
import {describe, it, expect} from 'vitest'
import {parseTypeInfo} from '../ts-utils'
import {deriveDocs} from '../index'

const directory = path.resolve(import.meta.dirname)
const FIXTURE_PATH = path.join(directory, 'fixtures')

describe('getPropTypeForComponent', {timeout: 30_000}, () => {
  it('extracts props for FunctionComponent', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'FunctionComponent')
    expect(info.props.foo).toMatchObject({name: 'foo', type: 'string', required: true})
    expect(info.props.bar).toMatchObject({name: 'bar', type: 'number', required: false})
    expect(info.props.baz).toMatchObject({name: 'baz', type: 'boolean', required: false})
  }, 10000)

  it('extracts props for ArrowComponent', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'ArrowComponent')
    expect(info.props.alpha).toMatchObject({name: 'alpha', type: 'number', required: true})
    expect(info.props.beta).toMatchObject({name: 'beta', type: 'string', required: false})
  })

  it('extracts props for DefaultExportComponent', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'DefaultExportComponent')
    expect(info.props.a).toMatchObject({name: 'a', type: 'string', required: true})
    expect(info.props.b).toMatchObject({name: 'b', type: 'boolean', required: false})
  })

  it('extracts props for ArrowComponent w/ indirection', () => {
    const info = parseTypeInfo(path.join(FIXTURE_PATH, 'exports'), 'ArrowComponent')
    expect(info.props.alpha).toMatchObject({name: 'alpha', type: 'number', required: true})
    expect(info.props.beta).toMatchObject({name: 'beta', type: 'string', required: false})
  })

  it('extracts props for a default export of an imported component', () => {
    const info = parseTypeInfo(path.join(FIXTURE_PATH, 'default-reexport'), 'ReexportedComponent')
    expect(info.props.title).toMatchObject({name: 'title', type: 'string', required: true})
  })

  it('extracts props for NestedComponent', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'NestedComponent')
    expect(info.props.bar).toMatchObject({name: 'bar', type: 'string', required: true})

    expect(info.subComponents).toHaveProperty('SubComponent')
    expect(info.subComponents?.SubComponent.props.foo).toMatchObject({name: 'foo', type: 'string', required: true})

    expect(info.subComponents).toHaveProperty('SubComponent2')
    expect(info.subComponents?.SubComponent2.props.baz).toMatchObject({name: 'baz', type: 'number', required: true})
  })

  it('extracts props for a standalone compound part without the parent props', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'NestedComponent.SubComponent')
    expect(info.componentName).toBe('NestedComponent.SubComponent')
    expect(info.props.foo).toMatchObject({name: 'foo', type: 'string', required: true})
    expect(info.props).not.toHaveProperty('bar')
  })

  it('rejects a nonexistent compound part', () => {
    expect(() => parseTypeInfo(FIXTURE_PATH, 'NestedComponent.Missing')).toThrow(
      'Component NestedComponent.Missing not found',
    )
  })

  describe('prop types', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'DeclaredTypes')
    const typeOf = (name: string) => info.props[name]?.type

    it('prints types as declared, keeping `typeof`', () => {
      expect(typeOf('children')).toBe('React.ReactNode')
      expect(typeOf('renderGroup')).toBe('typeof Group')
      expect(typeOf('hidden')).toBe('boolean | { narrow?: boolean; wide?: boolean; }')
    })

    it('keeps lookups into third-party types that resolve to an alias as written', () => {
      expect(typeOf('maxWidth')).toBe("React.CSSProperties['maxWidth']")
    })

    it('resolves type lookups', () => {
      expect(typeOf('label')).toBe('string')
      expect(typeOf('padding')).toBe('"condensed" | "none" | "normal"')
    })

    it('prints a prop declared identically in each union variant once', () => {
      expect(typeOf('onCancel')).toBe('() => void')
    })

    it('prints a generic `as` parameter as its constraint', () => {
      expect(info.subComponents?.Polymorphic.props.as?.type).toBe('React.ElementType')
    })

    it('uses a conditional check as the constraint of an unconstrained `as` parameter', () => {
      expect(info.subComponents?.ConditionalPolymorphic.props.as?.type).toBe('React.ElementType')
    })

    it("prefers a component's own `as` declaration over the polymorphic `as`", () => {
      expect(info.subComponents?.HeadingLike.props.as?.type).toBe("'h2' | 'h3'")
    })

    it('derives the default element of a polymorphic `as`', () => {
      expect(info.subComponents?.Polymorphic.props.as?.defaultValue).toBe('"div"')
      expect(info.subComponents?.ConditionalPolymorphic.props.as?.defaultValue).toBe('"section"')
    })

    it('keeps accepted props when another overload forbids them', () => {
      const props = info.subComponents?.Overloaded.props
      expect(props?.as).toMatchObject({type: 'React.ElementType', required: false})
      expect(props?.render).toMatchObject({type: 'React.ReactElement', required: false})
    })

    it('requires a prop only when every overload requires it', () => {
      const props = info.subComponents?.OptionalOverload.props
      expect(props?.label).toMatchObject({type: 'string', required: false})
      expect(props?.title).toMatchObject({type: 'string', required: true})
    })

    it('ignores never constraints from mutually exclusive union branches', () => {
      expect(info.subComponents?.ExclusivePolymorphic.props.as).toMatchObject({
        type: 'React.ElementType',
        required: false,
      })
    })

    it('marks props with a `@deprecated` tag', () => {
      expect(info.props.legacyVariant?.deprecated).toBe(true)
      expect(info.props.variant).not.toHaveProperty('deprecated')
    })

    it('takes JSDoc from the first documented declaration of a prop', () => {
      expect(info.subComponents?.Documented.props.disabled?.description).toBe('Closest to the component')
    })

    it('resolves props declared differently across union variants', () => {
      expect(typeOf('href')).toBe('string')
    })

    it('does not truncate resolved types', () => {
      expect(typeOf('status')).not.toContain('...')
      expect(typeOf('status')).toContain('"status-value-20"')
    })

    it('expands aliases that are not exported from a public entry point', () => {
      expect(typeOf('variant')).toBe("'primary' | 'secondary'")
    })

    it('includes props re-declared on top of React types, and skips the rest', () => {
      const optionProps = info.subComponents?.Option.props
      expect(optionProps?.value).toMatchObject({name: 'value', type: 'string', required: true})
      expect(optionProps?.label).toBeUndefined()
    })

    it('lists the skipped React props as inherited', () => {
      const option = info.subComponents?.Option
      expect(option?.inheritedProps).toContain('label')
      expect(option?.inheritedProps).not.toContain('value')
    })
  })

  describe('public aliases', () => {
    const info = parseTypeInfo(path.join(FIXTURE_PATH, 'public-api', 'src', 'PublicComponent'), 'PublicComponent')
    const typeOf = (name: string) => info.props[name]?.type

    it('keeps alias names exported from a public entry point', () => {
      expect(typeOf('size')).toBe('PublicSize')
    })

    it('expands internal aliases', () => {
      expect(typeOf('tone')).toBe("'neutral' | 'danger'")
      expect(typeOf('tones')).toBe("('neutral' | 'danger')[]")
    })

    it('resolves internal generic aliases and aliases of generic applications', () => {
      expect(typeOf('onPick')).toBe('(value: string) => void')
      expect(typeOf('smallSize')).toBe('"small"')
    })

    it('expands internal aliases in props declared in each union variant', () => {
      expect(typeOf('mode')).toBe("'neutral' | 'danger'")
    })
  })

  describe('dependency props', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'DependencyProps')

    it('derives props declared by Primer behaviors', () => {
      expect(info.props.align).toMatchObject({type: "'start' | 'center' | 'end'", required: false})
      expect(info.props.anchorOffset).toMatchObject({type: 'number', required: false})
      expect(info.inheritedProps).not.toContain('align')
    })

    it('derives relative-time accessor types and expands their aliases', () => {
      expect(info.props.datetime).toMatchObject({type: 'string', required: false})
      expect(info.props.date).toMatchObject({type: 'Date | null', required: false})
      expect(info.props.format?.type).toBe("'auto' | 'micro' | 'elapsed' | 'duration' | 'relative' | 'datetime'")
      expect(info.props.precision?.type).toBe(
        '"day" | "hour" | "millisecond" | "minute" | "month" | "second" | "week" | "year"',
      )
      expect(info.props.noTitle?.type).toBe('boolean')
      expect(info.props.onRelativeTimeUpdated?.type).toBe('((event: RelativeTimeUpdatedEvent) => void) | null')
    })

    it('keeps React and other dependency props excluded', () => {
      expect(info.props).not.toHaveProperty('id')
      expect(info.props).not.toHaveProperty('fill')
      expect(info.inheritedProps).toEqual(expect.arrayContaining(['id', 'fill']))
    })

    it('preserves component-specific documentation overrides for dependency props', () => {
      const docs = deriveDocs(
        {
          name: 'DependencyProps',
          props: [
            {
              name: 'align',
              derive: true,
              required: false,
              defaultValue: "'start'",
              description: 'Align the overlay with its anchor.',
            },
          ],
        },
        info,
      )

      expect(docs.props[0]).toMatchObject({
        type: "'start' | 'center' | 'end'",
        defaultValue: "'start'",
        description: 'Align the overlay with its anchor.',
      })
    })
  })

  it('excludes private props and props declared by internal types, including through Pick', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'Visibility')

    expect(Object.keys(info.props).sort()).toEqual(['label', 'legacy', 'publicLabel'])
    expect(info.props.legacy?.deprecated).toBe(true)
    expect(info.excludedProps).toEqual(
      expect.arrayContaining(['internalState', 'privateState', 'inheritedInternal', 'inheritedPrivate']),
    )
    expect(info.inheritedProps).not.toContain('internalState')
    expect(Object.keys(info.subComponents?.Part.props ?? {})).toEqual(['visible'])
    expect(info.subComponents?.Part.excludedProps).toEqual(['hidden'])
  })

  describe('passthrough', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'Passthrough')
    const passthroughOf = (name: string) => info.subComponents?.[name]?.passthrough

    it('reads the element from a polymorphic component type', () => {
      expect(passthroughOf('Polymorphic')).toEqual({
        element: 'a',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#attributes',
      })
    })

    it('reads the element from HTML attribute and element props types', () => {
      expect(passthroughOf('HTMLAttributesPart')?.element).toBe('div')
      expect(passthroughOf('ElementPropsPart')?.element).toBe('section')
    })

    it('skips components without passthrough props', () => {
      expect(info.passthrough).toBeUndefined()
      expect(passthroughOf('PickedPart')).toBeUndefined()
    })

    it('prefers a public component in the props type over the polymorphic element', () => {
      const parts = parseTypeInfo(path.join(FIXTURE_PATH, 'public-api', 'src', 'Polymorphics'), 'Polymorphics')
      expect(parts.subComponents?.Renamed.passthrough?.element).toBe('PublicComponent')
      expect(parts.subComponents?.Extended.passthrough?.element).toBe('span')
    })

    it('follows `export default X as Marker<typeof X>`', () => {
      expect(parseTypeInfo(path.join(FIXTURE_PATH, 'default-cast'), 'CastComponent').passthrough?.element).toBe('div')
    })

    it("reads another public component from its props type, but not the component's own props", () => {
      const publicApi = path.join(FIXTURE_PATH, 'public-api', 'src')
      expect(parseTypeInfo(path.join(publicApi, 'Wrapper'), 'Wrapper').passthrough).toEqual({
        element: 'PublicComponent',
        url: '/react/PublicComponent',
      })
      expect(parseTypeInfo(path.join(publicApi, 'PublicComponent'), 'PublicComponent').passthrough).toBeUndefined()
    })
  })
})
