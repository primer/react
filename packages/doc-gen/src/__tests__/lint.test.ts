import path from 'node:path'
import {describe, expect, it} from 'vitest'
import {compareDocsBaseline, getDocsDiagnosticKey, lintDocs, parseDocsBaseline} from '../lint'
import {parseTypeInfo} from '../ts-utils'
import type {AuthoredDocsFile} from '../types'

const fixtures = path.join(import.meta.dirname, 'fixtures')
const info = parseTypeInfo(fixtures, 'FunctionComponent')

function docs(): AuthoredDocsFile {
  return {
    name: 'FunctionComponent',
    props: ['foo', 'bar', 'baz'].map(name => ({name, derive: true, required: info.props[name]!.required})),
  }
}

describe('lintDocs', () => {
  it('prefers derivation for matching handwritten types while allowing contextual metadata', () => {
    const authored = docs()
    authored.props[0] = {
      name: 'foo',
      type: 'string',
      required: true,
      description: 'Contextual description',
      defaultValue: 'Contextual default',
    }

    expect(lintDocs(authored, info)).toContainEqual(expect.objectContaining({rule: 'prefer-derived', prop: 'foo'}))
    expect(authored.props[0]).toMatchObject({
      description: 'Contextual description',
      defaultValue: 'Contextual default',
    })
  })

  it('recognizes quote and whitespace differences without changing string literal contents', () => {
    const dependency = parseTypeInfo(fixtures, 'DependencyProps')
    const authored: AuthoredDocsFile = {
      name: 'DependencyProps',
      props: [{name: 'align', type: '"start"  |  "center" | "end"', required: false}],
    }
    expect(lintDocs(authored, dependency)).toContainEqual(
      expect.objectContaining({rule: 'prefer-derived', prop: 'align'}),
    )

    authored.props[0].type = '"st art" | "center" | "end"'
    expect(lintDocs(authored, dependency).some(diagnostic => diagnostic.rule === 'prefer-derived')).toBe(false)
  })

  it('ignores formatting inside template substitutions but preserves the literal text', () => {
    const parsed = {
      ...info,
      props: {...info.props, foo: {...info.props.foo!, type: '`start${string}a b`'}},
    }
    const authored = docs()
    authored.props[0] = {name: 'foo', derive: true, required: true, type: '`start${ string }a  b`'}

    expect(lintDocs(authored, parsed)).not.toContainEqual(
      expect.objectContaining({rule: 'redundant-override', prop: 'foo', field: 'type'}),
    )

    authored.props[0].type = '`start${ string }a b`'
    expect(lintDocs(authored, parsed)).toContainEqual(
      expect.objectContaining({rule: 'redundant-override', prop: 'foo', field: 'type'}),
    )
  })

  it('does not enforce derivation for different types or requiredness', () => {
    const authored = docs()
    authored.props[0] = {name: 'foo', type: 'string | number', required: true}
    authored.props[1] = {name: 'bar', type: 'number', required: true}
    expect(lintDocs(authored, info)).not.toContainEqual(expect.objectContaining({rule: 'prefer-derived'}))
  })

  it('treats omitted requiredness as optional in handwritten rows', () => {
    const authored: AuthoredDocsFile = {
      name: 'FunctionComponent',
      props: [
        {name: 'foo', type: 'string'},
        {name: 'bar', type: 'number'},
      ],
    }

    const findings = lintDocs(authored, info).filter(diagnostic => diagnostic.rule === 'prefer-derived')
    expect(findings).toEqual([expect.objectContaining({prop: 'bar'})])
  })

  it('reports individual redundant overrides but preserves intentional differences', () => {
    const authored = docs()
    authored.props[0] = {
      name: 'foo',
      derive: true,
      type: 'string',
      required: true,
      description: 'Contextual description',
      defaultValue: 'Contextual default',
    }
    expect(lintDocs(authored, info).filter(diagnostic => diagnostic.prop === 'foo')).toEqual([
      expect.objectContaining({rule: 'redundant-override', field: 'type'}),
      expect.objectContaining({rule: 'redundant-override', field: 'required'}),
    ])
  })

  it('reports missing docs, stale manual rows, and broken derivation separately', () => {
    const authored = docs()
    authored.props = [
      ...authored.props.filter(prop => prop.name !== 'bar'),
      {name: 'removed', type: 'boolean', required: false},
      {name: 'broken', derive: true, type: 'boolean', required: false},
    ]
    expect(lintDocs(authored, info)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({rule: 'missing-docs', prop: 'bar'}),
        expect.objectContaining({rule: 'stale-prop', prop: 'removed'}),
        expect.objectContaining({rule: 'unresolved-derived-prop', prop: 'broken'}),
      ]),
    )
  })

  it('allows native handwritten props and intentional privacy omissions, but reports documented private props', () => {
    const visibility = parseTypeInfo(fixtures, 'Visibility')
    const authored: AuthoredDocsFile = {
      name: 'Visibility',
      props: [
        {name: 'label', derive: true, required: true},
        {name: 'legacy', derive: true, required: false},
        {name: 'publicLabel', derive: true, required: false},
        {name: 'id', type: 'string', required: false},
      ],
    }
    const baseline = lintDocs(authored, visibility)
    expect(
      baseline.filter(
        diagnostic => diagnostic.rule !== 'redundant-override' && diagnostic.rule !== 'missing-component',
      ),
    ).toEqual([])

    authored.props.push({name: 'internalState', type: 'boolean', required: false})
    expect(lintDocs(authored, visibility)).toContainEqual(
      expect.objectContaining({rule: 'excluded-prop', prop: 'internalState'}),
    )
  })

  it('checks static and sibling tables and reports unsupported helper mappings', () => {
    const info = parseTypeInfo(path.join(fixtures, 'siblings'), 'DataTable', undefined, ['Table', 'Table.Head'])
    const authored: AuthoredDocsFile = {
      name: 'DataTable',
      props: [{name: 'rows', derive: true, required: true}],
      subcomponents: [
        {name: 'Table', props: []},
        {name: 'Table.Head', props: [{name: 'old', type: 'boolean', required: false}]},
        {name: 'Column options', props: [{name: 'width', type: 'string', required: false}]},
      ],
    }
    expect(lintDocs(authored, info)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({component: 'Table', rule: 'missing-docs', prop: 'dense'}),
        expect.objectContaining({component: 'Table.Head', rule: 'stale-prop', prop: 'old'}),
        expect.objectContaining({component: 'Column options', rule: 'unresolved-component'}),
      ]),
    )
  })

  it('reports an extracted static subcomponent that has no docs table', () => {
    const visibility = parseTypeInfo(fixtures, 'Visibility')
    expect(lintDocs({name: 'Visibility', props: []}, visibility)).toContainEqual(
      expect.objectContaining({component: 'Visibility.Part', rule: 'missing-component'}),
    )
  })

  it('reports empty extraction as unresolved rather than claiming every row is stale', () => {
    expect(lintDocs(docs(), {...info, props: {}})).toEqual([
      expect.objectContaining({component: 'FunctionComponent', rule: 'unresolved-component'}),
      ...['foo', 'bar', 'baz'].map(prop => expect.objectContaining({rule: 'unresolved-derived-prop', prop})),
    ])
  })

  it('reports new broken derivations in a table with a baselined component warning', () => {
    const authored = docs()
    authored.subcomponents = [{name: 'Helper props', props: [{name: 'value', required: false, type: 'string'}]}]
    const keys = () =>
      lintDocs(authored, info).map(diagnostic => getDocsDiagnosticKey('Component.docs.json', diagnostic))
    const baseline = keys()
    authored.subcomponents[0].props[0].derive = true

    expect(compareDocsBaseline(keys(), baseline)).toEqual({
      added: ['Component.docs.json:Helper props:value:unresolved-derived-prop:'],
      stale: [],
    })
  })
})

describe('incremental docs lint baseline', () => {
  it('rejects new violations and identifies resolved exceptions, including per-field overrides', () => {
    const file = 'Component.docs.json'
    const old = getDocsDiagnosticKey(file, {
      component: 'Component',
      prop: 'value',
      rule: 'redundant-override',
      field: 'type',
      message: '',
    })
    const added = getDocsDiagnosticKey(file, {
      component: 'Component',
      prop: 'value',
      rule: 'redundant-override',
      field: 'required',
      message: '',
    })
    expect(compareDocsBaseline([added, 'unchanged'], [old, 'unchanged'])).toEqual({
      added: [added],
      stale: [old],
    })
  })

  it.each(['{}', '[1]', '["duplicate","duplicate"]'])('rejects malformed baseline %s', content => {
    expect(() => parseDocsBaseline(content)).toThrow('array of unique diagnostic keys')
  })
})
