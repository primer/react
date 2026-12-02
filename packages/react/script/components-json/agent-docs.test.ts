import {describe, expect, it} from 'vitest'
import {buildDocs, componentDocsDir, parseComponentDocs, renderExamplesDocs, renderPropsDocs} from './agent-docs'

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

  it('renders examples from stories that do not take args', () => {
    const markdown = renderExamplesDocs(
      parseComponentDocs({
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
      }),
    )

    expect(markdown).toBe(
      [
        '# Example examples',
        '',
        'Each example is a render function from the Storybook stories for `Example`. Imports are omitted. Import `Example` from `@primer/react/experimental`.',
        '',
        '## Default',
        '',
        '```tsx',
        '() => <Example />',
        '```',
        '',
        '## Leading visual',
        '',
        '````tsx',
        'function LeadingVisual() {\n  return <Example>```</Example>\n}',
        '````',
        '',
      ].join('\n'),
    )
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

    expect(files.has('docs/components/Zeta/examples.md')).toBe(false)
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
        '| `Alpha` | [`props.md`](components/Alpha/props.md), [`examples.md`](components/Alpha/examples.md) |',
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
