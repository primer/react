import {describe, expect, it} from 'vitest'
import path from 'node:path'
import {compareTSDocsForComponent, createComparisonSummary, deriveDocs, processDocsFile} from '..'
import type ts from 'typescript'
import type {AuthoredDocsFile} from '../types'
import type {TSParsedComponentInfo} from '../ts-utils'

describe('compareProps', () => {
  it('Marks props that match as the same', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'testProp',
          type: 'string',
          required: true,
          defaultValue: 'default',
          description: 'A test prop',
        },
      ],
    }

    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        testProp: {
          name: 'testProp',
          propSymbol: null as unknown as ts.Symbol,
          type: 'string',
          required: true,
          defaultValue: 'default',
          description: 'A test prop',
        },
      },
    }

    const comparison = createComparisonSummary(docs.props, parsedTSInfo)

    expect(comparison).toEqual({
      testProp: {
        name: 'testProp',
        missingInTS: false,
        missingInDocs: false,
        mismatchedType: false,
        mismatchedRequired: false,
        mismatchedDefaultValue: false,
        missingJSDoc: false,
      },
    })
  })

  it('Marks prop missing in TS', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'onlyInDocs',
          type: 'string',
          required: false,
          defaultValue: '',
          description: 'Docs only prop',
        },
      ],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {},
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison).toEqual({
      onlyInDocs: expect.objectContaining({
        missingInTS: true,
        missingInDocs: false,
      }),
    })
  })

  it('Marks prop missing in Docs', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        onlyInTS: {
          name: 'onlyInTS',
          propSymbol: null as unknown as ts.Symbol,
          type: 'number',
          required: false,
          defaultValue: undefined,
          description: 'TS only prop',
        },
      },
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison).toEqual({
      onlyInTS: expect.objectContaining({
        missingInTS: false,
        missingInDocs: true,
      }),
    })
  })

  it('Detects mismatched type', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'foo',
          type: 'string',
          required: false,
          defaultValue: '',
          description: '',
        },
      ],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        foo: {
          name: 'foo',
          propSymbol: null as unknown as ts.Symbol,
          type: 'number',
          required: false,
          defaultValue: undefined,
          description: '',
        },
      },
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison.foo.mismatchedType).toBe(true)
  })

  it('Detects mismatched required', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'bar',
          type: 'string',
          required: true,
          defaultValue: '',
          description: '',
        },
      ],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        bar: {
          name: 'bar',
          propSymbol: null as unknown as ts.Symbol,
          type: 'string',
          required: false,
          defaultValue: undefined,
          description: '',
        },
      },
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison.bar.mismatchedRequired).toBe(true)
  })

  it('Detects mismatched default value', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'baz',
          type: 'string',
          required: false,
          defaultValue: 'abc',
          description: '',
        },
      ],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        baz: {
          name: 'baz',
          propSymbol: null as unknown as ts.Symbol,
          type: 'string',
          required: false,
          defaultValue: 'def',
          description: '',
        },
      },
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison.baz.mismatchedDefaultValue).toBe(true)
  })

  it('Detects missing JSDoc', () => {
    const docs: AuthoredDocsFile = {
      name: 'TestComponent',
      props: [
        {
          name: 'qux',
          type: 'string',
          required: false,
          defaultValue: '',
          description: 'Should have JSDoc',
        },
      ],
    }
    const parsedTSInfo: TSParsedComponentInfo = {
      componentName: 'TestComponent',
      componentPath: '../TestComponent',
      sourceFile: '../TestComponent.tsx',
      props: {
        qux: {
          name: 'qux',
          propSymbol: null as unknown as ts.Symbol,
          type: 'string',
          required: false,
          defaultValue: '',
          description: '',
        },
      },
    }
    const comparison = createComparisonSummary(docs.props, parsedTSInfo)
    expect(comparison.qux.missingJSDoc).toBe(true)
  })
})

describe('processDocsFile', () => {
  it('omits private authored props even when no props are derived', () => {
    const docs = processDocsFile(path.join(import.meta.dirname, 'fixtures', 'Visibility.docs.json'))

    expect(docs.props).toEqual([{name: 'label', type: 'string', required: true}])
    expect(docs.subcomponents?.[0].props).toEqual([{name: 'visible', type: 'string', required: false}])
    expect(docs.passthrough).toBeUndefined()
  })

  it('derives root and subcomponent props from TypeScript', () => {
    const docs = processDocsFile(path.join(import.meta.dirname, 'fixtures', 'NestedComponent.docs.json'))

    expect(docs.props).toEqual([{name: 'bar', type: 'string', required: true, description: ''}])
    expect(docs.subcomponents).toEqual([
      {
        name: 'NestedComponent.SubComponent',
        props: [
          {
            name: 'foo',
            type: 'string',
            required: true,
            defaultValue: '"hello"',
            description: 'Text for the sub component',
          },
        ],
      },
      {name: 'NestedComponent.SubComponent2', props: [{name: 'baz', type: 'number', description: 'Authored'}]},
    ])
  })

  it('derives subcomponents named after another export from the same entry file', () => {
    const docs = processDocsFile(path.join(import.meta.dirname, 'fixtures', 'siblings', 'DataTable.docs.json'))

    expect(docs.props).toEqual([{name: 'rows', type: 'number', required: true, description: ''}])
    expect(docs.subcomponents).toEqual([
      {
        name: 'Table',
        props: [
          {
            name: 'dense',
            type: 'boolean',
            required: false,
            defaultValue: 'false',
            description: 'Reduce the cell padding',
          },
        ],
      },
      {name: 'Table.Head', props: [{name: 'sticky', type: 'boolean', required: true, description: ''}]},
      {name: 'TableOptions', props: [{name: 'onSort', type: '() => void'}]},
      {name: 'Column options', props: [{name: 'width', type: 'string'}]},
    ])
  })

  it('only matches sibling exports that are components', () => {
    const {subComponents} = compareTSDocsForComponent(
      path.join(import.meta.dirname, 'fixtures', 'siblings', 'DataTable.docs.json'),
    )

    expect(subComponents?.map(sub => sub?.componentName)).toEqual(['Table', 'Table.Head'])
  })
})

describe('compareTSDocsForComponent', () => {
  it('compares TypeScript against the derived docs', () => {
    const {propCompareResults, subComponents} = compareTSDocsForComponent(
      path.join(import.meta.dirname, 'fixtures', 'NestedComponent.docs.json'),
    )

    expect(propCompareResults.bar.mismatchedRequired).toBeFalsy()
    expect(subComponents?.[0]?.propCompareResults.foo.mismatchedRequired).toBeFalsy()
  })
})

describe('deriveDocs', () => {
  const parsedTSInfo: TSParsedComponentInfo = {
    componentName: 'TestComponent',
    componentPath: '../TestComponent',
    sourceFile: '../TestComponent.tsx',
    props: {},
    passthrough: {element: 'div', url: 'derived'},
  }

  it('derives passthrough when the docs do not author one', () => {
    expect(deriveDocs({name: 'TestComponent', props: []}, parsedTSInfo).passthrough).toEqual({
      element: 'div',
      url: 'derived',
    })
  })

  it('keeps an authored passthrough', () => {
    const passthrough = {element: 'Button', url: '/react/Button'}
    expect(deriveDocs({name: 'TestComponent', props: [], passthrough}, parsedTSInfo).passthrough).toBe(passthrough)
  })
})
