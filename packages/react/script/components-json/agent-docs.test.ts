import {describe, expect, it} from 'vitest'
import {buildDocs, componentDocsDir, parseComponentDocs} from './agent-docs'

describe('agent-docs', () => {
  it('does not generate prop tables or index components without examples', () => {
    const component = {
      name: 'Example',
      importPath: '@primer/react',
      props: [{name: 'variant', type: "'primary' | 'secondary'"}],
      subcomponents: [{name: 'Example.Item', props: [{name: 'label', type: 'string'}]}],
    }
    const files = buildDocs([component])

    expect([...files.keys()]).toEqual(['docs/index.md'])
    expect(files.get('docs/index.md')).not.toContain('`Example`')
  })

  it('maps import paths to output folders', () => {
    const paths = (['@primer/react', '@primer/react/next', '@primer/react/drafts'] as const).map(importPath => {
      return componentDocsDir(
        parseComponentDocs({
          name: 'Example',
          importPath,
        }),
      )
    })

    expect(paths).toEqual(['docs/components/Example', 'docs/next/components/Example', 'docs/drafts/components/Example'])
  })

  it('rejects unsafe names and unknown import paths', () => {
    expect(() => {
      return parseComponentDocs({
        name: '../Example',
        importPath: '@primer/react',
      })
    }).toThrow('Unsafe component name')
    expect(() => {
      return parseComponentDocs({
        name: 'Example',
        importPath: '@primer/react/unknown',
      })
    }).toThrow('Unsupported component importPath')
  })

  it('rejects case-insensitive path conflicts', () => {
    expect(() => {
      return buildDocs([
        {
          name: 'Example',
          importPath: '@primer/react',
        },
        {
          name: 'EXAMPLE',
          importPath: '@primer/react',
        },
      ])
    }).toThrow('Conflicting documentation path')
  })

  it('links to separate files for examples without args or duplicate code', () => {
    const files = buildDocs([
      {
        name: 'Example',
        importPath: '@primer/react/experimental',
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
        stories: [
          {
            id: 'components-zeta--default',
            code: '() => <Zeta />',
          },
        ],
      },
      {
        name: 'WithoutExamples',
        importPath: '@primer/react',
      },
      {
        name: 'Beta',
        importPath: '@primer/react/experimental',
        stories: [
          {
            id: 'experimental-components-beta--default',
            code: '() => <Beta />',
          },
        ],
      },
      {
        name: 'Alpha',
        importPath: '@primer/react',
        stories: [
          {
            id: 'components-alpha--default',
            code: '() => <Alpha />',
          },
        ],
      },
    ])

    expect(files.has('docs/components/WithoutExamples/examples/index.md')).toBe(false)
    expect([...files.keys()].some(file => file.endsWith('/props.md'))).toBe(false)
    expect(files.get('docs/index.md')).toBe(
      [
        '# Component examples',
        '',
        'Links are relative to this file. For exports and prop types, follow the `types` entrypoints in the package root `package.json`.',
        '',
        '## `@primer/react`',
        '',
        '| Component | Topics |',
        '| --- | --- |',
        '| `Alpha` | [`examples/index.md`](components/Alpha/examples/index.md) |',
        '| `Zeta` | [`examples/index.md`](components/Zeta/examples/index.md) |',
        '',
        '## `@primer/react/experimental`',
        '',
        '| Component | Topics |',
        '| --- | --- |',
        '| `Beta` | [`examples/index.md`](experimental/components/Beta/examples/index.md) |',
        '',
      ].join('\n'),
    )
  })
})
