import {describe, expect, it} from 'vitest'
import {buildDocs, componentDocsDir, parseComponentDocs, renderPropsDocs} from './agent-docs'

describe('agent-docs', () => {
  it('applies defaults for optional .docs.json fields', () => {
    const docs = parseComponentDocs({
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
      parseComponentDocs({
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
      parseComponentDocs({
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
      return componentDocsDir(
        parseComponentDocs({
          name: 'Example',
          importPath,
          props: [],
        }),
      )
    })

    expect(paths).toEqual(['docs/components/Example', 'docs/next/components/Example', 'docs/drafts/components/Example'])
  })

  it('builds documentation for compound component names', () => {
    const files = buildDocs([
      {
        name: 'SelectPanel.Root',
        importPath: '@primer/react',
        props: [],
      },
    ])

    expect(files.get('docs/components/SelectPanel.Root/props.md')).toContain('# SelectPanel.Root props')
  })

  it.each(['Example..Item', 'Example.', '.Example', 'Example/Item', 'Example\\Item'])(
    'rejects unsafe compound component name %s',
    name => {
      expect(() => parseComponentDocs({name, importPath: '@primer/react', props: []})).toThrow('Unsafe component name')
    },
  )

  it('rejects unsafe names, unknown import paths, and unsafe passthrough URLs', () => {
    expect(() => {
      return parseComponentDocs({
        name: '../Example',
        importPath: '@primer/react',
        props: [],
      })
    }).toThrow('Unsafe component name')
    expect(() => {
      return parseComponentDocs({
        name: 'Example',
        importPath: '@primer/react/unknown',
        props: [],
      })
    }).toThrow('Unsupported component importPath')
    expect(() => {
      return parseComponentDocs({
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
    }).toThrow('Conflicting documentation path')
  })

  it('links to separate files for examples without args or duplicate code', () => {
    const files = buildDocs([
      {
        name: 'Example',
        importPath: '@primer/react/experimental',
        props: [],
        stories: [
          {
            id: 'experimental-components-example--default',
            code: '() => <Example />',
          },
          {
            id: 'experimental-components-example-features--leading-visual',
            code: 'function LeadingVisual() {\n  return <Example>```</Example>\n}',
          },
          {
            id: 'experimental-components-example-other-features--leading-visual',
            code: '() => <Example leadingVisual />',
          },
          {
            id: 'experimental-components-example-features--playground',
            code: '(args) => <Example {...args} />',
          },
          {
            id: 'experimental-components-example-features--sized',
            code: '({ size }) => <Example size={size} />',
          },
          {
            id: 'experimental-components-other-features--default-copy',
            code: '() => <Example />',
          },
        ],
      },
    ])

    const dir = 'docs/experimental/components/Example/examples'
    expect(files.get(`${dir}/index.md`)).toBe(
      [
        '# Example examples',
        '',
        '- [Default](experimental-components-example--default.md)',
        '- [Leading visual](experimental-components-example-features--leading-visual.md)',
        '- [Leading visual](experimental-components-example-other-features--leading-visual.md)',
        '',
      ].join('\n'),
    )
    expect(files.get(`${dir}/experimental-components-example--default.md`)).toBe(
      [
        '# Example: Default',
        '',
        'Imports are omitted. Import `Example` from `@primer/react/experimental`.',
        '',
        '```tsx',
        '() => <Example />',
        '```',
        '',
      ].join('\n'),
    )
    expect(files.get(`${dir}/experimental-components-example-features--leading-visual.md`)).toContain(
      '````tsx\nfunction LeadingVisual() {\n  return <Example>```</Example>\n}\n````',
    )
    expect(files.get(`${dir}/experimental-components-example-other-features--leading-visual.md`)).toContain(
      '() => <Example leadingVisual />',
    )
    expect(
      [...files.keys()].filter(file => {
        return file.startsWith(`${dir}/`)
      }),
    ).toHaveLength(4)
  })

  it('rejects story IDs that cannot be used as example filenames', () => {
    expect(() => {
      return buildDocs([
        {
          name: 'Example',
          importPath: '@primer/react',
          props: [],
          stories: [
            {
              id: 'components/example--default',
              code: '() => <Example />',
            },
          ],
        },
      ])
    }).toThrow('Unsupported Storybook story ID')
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
        stories: [
          {
            id: 'components-alpha--default',
            code: '() => <Alpha />',
          },
        ],
      },
    ])

    expect(files.has('docs/components/Zeta/examples/index.md')).toBe(false)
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
        '| `Alpha` | [`props.md`](components/Alpha/props.md), [`examples/index.md`](components/Alpha/examples/index.md) |',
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
