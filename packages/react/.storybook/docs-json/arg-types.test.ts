import {describe, expect, test} from 'vitest'
import {createDocsLookup, createDocsStoryLookup, parseStringLiteralUnion, toArgTypes} from './arg-types'

describe('parseStringLiteralUnion', () => {
  test('returns the values of a string literal union', () => {
    expect(parseStringLiteralUnion(`'small' | 'medium' | "large" | undefined`)).toEqual(['small', 'medium', 'large'])
  })

  test('returns undefined when any member is not a string literal', () => {
    expect(parseStringLiteralUnion(`'small' | number`)).toBeUndefined()
    expect(parseStringLiteralUnion('React.ReactNode')).toBeUndefined()
  })
})

describe('toArgTypes', () => {
  test('maps docs.json types to controls', () => {
    const argTypes = toArgTypes({
      name: 'Button',
      props: [
        {name: 'block', type: 'boolean', defaultValue: 'false'},
        {name: 'size', type: `'small' | 'medium' | 'large'`, defaultValue: `'medium'`},
        {name: 'role', type: `'a' | 'b' | 'c' | 'd' | 'e' | 'f'`},
        {name: 'leadingVisual', type: 'React.ElementType', required: true},
        {name: 'old', type: 'string', deprecated: true, description: 'Use new.'},
      ],
    })

    expect(argTypes.block).toMatchObject({control: {type: 'boolean'}, table: {defaultValue: {summary: 'false'}}})
    expect(argTypes.size).toMatchObject({control: {type: 'radio'}, options: ['small', 'medium', 'large']})
    expect(argTypes.role.control).toEqual({type: 'select'})
    expect(argTypes.leadingVisual.table?.type?.summary).toBe('React.ElementType')
    expect(argTypes.leadingVisual.type).toBeUndefined()
    expect(argTypes.leadingVisual.control).toBeUndefined()
    expect(argTypes.old.description).toBe('**Deprecated.** Use new.')
  })
})

describe('createDocsLookup', () => {
  test('finds forwardRef components by the render function name', () => {
    const Table = {render: function Table() {}}
    const table = {name: 'Table', props: []}
    const findDocs = createDocsLookup([{name: 'DataTable', props: [], subcomponents: [table]}])

    expect(findDocs(Table)).toBe(table)
  })

  test('finds components by displayName and registers compound members', () => {
    const Item = () => null
    const List = Object.assign(() => null, {displayName: 'ActionList', Item})
    const findDocs = createDocsLookup([
      {
        name: 'ActionList',
        importPath: '@primer/react',
        props: [],
        subcomponents: [{name: 'ActionList.Item', props: []}],
      },
    ])

    expect(findDocs(Item)).toBeUndefined()
    expect(findDocs(List)?.name).toBe('ActionList')
    expect(findDocs(Item)?.name).toBe('ActionList.Item')
  })

  test('does not match names documented by more than one docs.json', () => {
    const Dialog = Object.assign(() => null, {displayName: 'Dialog'})
    const findDocs = createDocsLookup([
      {name: 'Dialog', importPath: '@primer/react', props: []},
      {name: 'Dialog', importPath: '@primer/react/deprecated', props: []},
    ])

    expect(findDocs(Dialog)).toBeUndefined()
  })
})

describe('createDocsStoryLookup', () => {
  test('distinguishes components that share a name by story group', () => {
    const current = {name: 'Dialog', props: [], stories: [{id: 'components-dialog--default'}]}
    const deprecated = {
      name: 'Dialog',
      importPath: '@primer/react/deprecated',
      props: [],
      stories: [{id: 'components-dialog--default'}, {id: 'deprecated-components-dialog--default'}],
    }
    const findDocs = createDocsStoryLookup([current, deprecated])

    expect(findDocs('components-dialog--docs')).toBe(current)
    expect(findDocs('deprecated-components-dialog')).toBe(deprecated)
    expect(findDocs('components-other')).toBeUndefined()
  })
})
