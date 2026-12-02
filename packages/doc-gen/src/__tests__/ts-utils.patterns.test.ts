import path from 'path'
import {describe, it, expect} from 'vitest'
import {parseTypeInfo} from '../ts-utils'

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

  it('extracts props for NestedComponent', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'NestedComponent')
    expect(info.props.bar).toMatchObject({name: 'bar', type: 'string', required: true})

    expect(info.subComponents).toHaveProperty('SubComponent')
    expect(info.subComponents?.SubComponent.props.foo).toMatchObject({name: 'foo', type: 'string', required: true})

    expect(info.subComponents).toHaveProperty('SubComponent2')
    expect(info.subComponents?.SubComponent2.props.baz).toMatchObject({name: 'baz', type: 'number', required: true})
  })

  describe('prop types', () => {
    const info = parseTypeInfo(FIXTURE_PATH, 'DeclaredTypes')
    const typeOf = (name: string) => info.props[name]?.type

    it('prints types as declared, keeping aliases and `typeof`', () => {
      expect(typeOf('children')).toBe('React.ReactNode')
      expect(typeOf('renderGroup')).toBe('typeof Group')
      expect(typeOf('variant')).toBe('Variant')
      expect(typeOf('hidden')).toBe('boolean | { narrow?: boolean; wide?: boolean; }')
    })

    it('resolves indexed access types', () => {
      expect(typeOf('label')).toBe('string')
    })

    it('resolves props declared differently across union variants', () => {
      expect(typeOf('href')).toBe('string')
    })

    it('does not truncate resolved types', () => {
      expect(typeOf('status')).not.toContain('...')
      expect(typeOf('status')).toContain('"status-value-20"')
    })

    it('includes props re-declared on top of React types, and skips the rest', () => {
      const optionProps = info.subComponents?.Option.props
      expect(optionProps?.value).toMatchObject({name: 'value', type: 'string', required: true})
      expect(optionProps?.label).toBeUndefined()
    })
  })
})
