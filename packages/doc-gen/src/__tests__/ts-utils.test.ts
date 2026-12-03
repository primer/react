import {describe, it, expect} from 'vitest'
import path from 'node:path'
import {parseTypeInfo, generateJSDocString, getSharedTSProgram, getTSProgram} from '../ts-utils'

const directory = path.resolve(import.meta.dirname)
const FIXTURE_PATH = path.join(directory, 'fixtures')

describe('generateJSDocString', () => {
  const info = parseTypeInfo(FIXTURE_PATH, 'FunctionComponent')

  it('basic props', async () => {
    const jsDocs = generateJSDocString(info.props.foo!, {
      defaultValue: 'new default value',
      name: 'foo',
      required: true,
      description: 'Updated description',
    })

    expect(jsDocs).toMatchInlineSnapshot(`
      "/**
       * Updated description
       *
       * @default "new default value"
       */"
    `)
  })

  it('string escaping', async () => {
    const jsDocs = generateJSDocString(info.props.foo!, {
      defaultValue: '"new default value"',
      name: 'foo',
      required: true,
      description: 'Updated description',
    })

    expect(jsDocs).toMatchInlineSnapshot(`
      "/**
       * Updated description
       *
       * @default "new default value"
       */"
    `)
  })

  it('deprecated', async () => {
    const jsDocs = generateJSDocString(info.props.foo!, {
      defaultValue: 'new default value',
      name: 'foo',
      required: true,
      deprecated: true,
      description: 'Updated description',
    })

    expect(jsDocs).toMatchInlineSnapshot(`
      "/**
       * Updated description
       *
       * @default "new default value"
       * @deprecated
       */"
    `)
  })
})

describe('getSharedTSProgram', () => {
  it('reuses one program for every directory under the same tsconfig', () => {
    const program = getSharedTSProgram(FIXTURE_PATH)

    expect(getSharedTSProgram(path.join(FIXTURE_PATH, 'siblings'))).toBe(program)
    expect(getSharedTSProgram(path.join(FIXTURE_PATH, 'public-api', 'src'))).not.toBe(program)
  })

  it('leaves test and story files out of the root files', () => {
    const isTestFile = (fileName: string) => fileName.endsWith('.test.ts')

    const program = getTSProgram(FIXTURE_PATH)
    try {
      expect(program.rootFileNames.some(isTestFile)).toBe(true)
      expect(getSharedTSProgram(FIXTURE_PATH).rootFileNames.some(isTestFile)).toBe(false)
    } finally {
      program.dispose()
    }
  })
})
