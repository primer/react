import {describe, expect, it} from 'vitest'
import {buildDocs, parsePropsDocs, propsDocsPath, renderPropsDocs} from './props-docs'

describe('props-docs', () => {
  it('applies defaults for optional .docs.json fields', () => {
    const docs = parsePropsDocs({
      name: 'Example',
      importPath: '@primer/react',
      props: [
        {
          name: 'variant',
          type: "'primary' | 'secondary'",
        },
      ],
    })

    expect(docs.subcomponents).toEqual([])
    expect(docs.passthrough).toBeNull()
    expect(docs.props[0]).toEqual({
      name: 'variant',
      type: "'primary' | 'secondary'",
      description: '',
      required: false,
      defaultValue: '',
      deprecated: false,
    })
  })

  it('renders an empty default as unspecified', () => {
    const markdown = renderPropsDocs(
      parsePropsDocs({
        name: 'Example',
        importPath: '@primer/react',
        props: [
          {
            name: 'label',
            type: 'string',
            defaultValue: '',
            required: true,
            description: 'The `label` text',
          },
          {
            name: 'size',
            type: "'small' | 'medium'",
            defaultValue: "'medium'",
            deprecated: true,
          },
        ],
      }),
    )

    expect(markdown).toContain('| `label` | `string` | Yes |  | The `label` text |')
    expect(markdown).toContain("| `size` | `'small' \\| 'medium'` | No | `'medium'` | **Deprecated.** |")
  })

  it('renders passthrough and subcomponents', () => {
    const markdown = renderPropsDocs(
      parsePropsDocs({
        name: 'Example',
        importPath: '@primer/react/experimental',
        props: [],
        passthrough: {
          element: 'div',
          url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/div',
        },
        subcomponents: [
          {
            name: 'Example.Item',
            props: [],
          },
        ],
      }),
    )

    expect(markdown).toBe(
      [
        '# Example props',
        '',
        'Accepts additional props for [`div`](<https://developer.mozilla.org/en-US/docs/Web/HTML/Element/div>).',
        '',
        'No props are documented.',
        '',
        '## Subcomponents',
        '',
        '### `Example.Item`',
        '',
        'No props are documented.',
        '',
      ].join('\n'),
    )
  })

  it('maps import paths to output folders', () => {
    const paths = (['@primer/react', '@primer/react/next', '@primer/react/drafts'] as const).map(importPath => {
      return propsDocsPath(
        parsePropsDocs({
          name: 'Example',
          importPath,
          props: [],
        }),
      )
    })

    expect(paths).toEqual([
      'docs/components/Example/props.md',
      'docs/next/components/Example/props.md',
      'docs/drafts/components/Example/props.md',
    ])
  })

  it('rejects unsafe names, unknown import paths, and unsafe passthrough URLs', () => {
    expect(() => {
      return parsePropsDocs({
        name: '../Example',
        importPath: '@primer/react',
        props: [],
      })
    }).toThrow('Unsafe component name')
    expect(() => {
      return parsePropsDocs({
        name: 'Example',
        importPath: '@primer/react/unknown',
        props: [],
      })
    }).toThrow('Unsupported component importPath')
    expect(() => {
      return parsePropsDocs({
        name: 'Example',
        importPath: '@primer/react',
        props: [],
        passthrough: {
          element: 'div',
          url: 'javascript:alert(1)',
        },
      })
    }).toThrow('Unsupported passthrough URL')
  })

  it('rejects case-insensitive path conflicts', () => {
    expect(() => {
      return buildDocs([
        {
          name: 'Example',
          importPath: '@primer/react',
          props: [],
        },
        {
          name: 'EXAMPLE',
          importPath: '@primer/react',
          props: [],
        },
      ])
    }).toThrow('Conflicting props documentation path')
  })

  it('builds an index grouped by import path and sorted by name', () => {
    const files = buildDocs([
      {
        name: 'Zeta',
        importPath: '@primer/react',
        props: [],
      },
      {
        name: 'Beta',
        importPath: '@primer/react/experimental',
        props: [],
      },
      {
        name: 'Alpha',
        importPath: '@primer/react',
        props: [],
      },
    ])

    expect(files.get('docs/index.md')).toBe(
      [
        '# Component docs',
        '',
        'Links are relative to this file.',
        '',
        '## `@primer/react`',
        '',
        '| Component | Topics |',
        '| --- | --- |',
        '| `Alpha` | [`props.md`](components/Alpha/props.md) |',
        '| `Zeta` | [`props.md`](components/Zeta/props.md) |',
        '',
        '## `@primer/react/experimental`',
        '',
        '| Component | Topics |',
        '| --- | --- |',
        '| `Beta` | [`props.md`](experimental/components/Beta/props.md) |',
        '',
      ].join('\n'),
    )
  })
})
