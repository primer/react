import {describe, it, expect} from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {parseTypeInfo, generateJSDocString, getSharedTSProgram, getTSProgram, updateJSDocsForProp} from '../ts-utils'
import {disposeSharedTSPrograms} from '../compiler'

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

  describe('updateJSDocsForProp', () => {
    it('updates and inserts JSDoc using TypeScript 7 source locations', async () => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-gen-'))
      const sourceFile = path.join(directory, 'Example.tsx')
      fs.writeFileSync(path.join(directory, 'tsconfig.json'), JSON.stringify({include: ['Example.tsx']}))
      fs.writeFileSync(
        sourceFile,
        `export function Example(props: {
    /** Existing description */
    first: string
    second: boolean
  }) { return null }
  `,
      )
      const program = getTSProgram(directory)
      try {
        const info = parseTypeInfo(directory, 'Example', program)
        await updateJSDocsForProp(
          info.props.second!,
          {name: 'second', type: 'boolean', required: true, description: 'Second description', defaultValue: 'true'},
          directory,
        )
        await updateJSDocsForProp(
          info.props.first!,
          {name: 'first', type: 'string', required: true, description: 'First description'},
          directory,
        )
        const result = fs.readFileSync(sourceFile, 'utf8')
        expect(result).toContain('First description')
        expect(result).toContain('Second description')
        expect(result).toContain('@default true')
        expect(result).not.toContain('Existing description')
      } finally {
        program.dispose()
        fs.rmSync(directory, {recursive: true, force: true})
      }
    })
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

  it('disposes cached programs and creates fresh ones on the next access', () => {
    const previous = getSharedTSProgram(FIXTURE_PATH)
    disposeSharedTSPrograms()
    previous.dispose()
    const next = getSharedTSProgram(FIXTURE_PATH)
    expect(next).not.toBe(previous)
    expect(next.project.program.getSourceFile(path.join(FIXTURE_PATH, 'FunctionComponent.tsx'))).toBeDefined()
    disposeSharedTSPrograms()
  })
})
