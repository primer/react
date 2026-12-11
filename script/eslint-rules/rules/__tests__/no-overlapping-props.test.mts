/* eslint-disable github/unescaped-html-literal -- RuleTester fixtures are TypeScript strings */
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {RuleTester} from 'eslint'
import {describe, it} from 'vitest'
import tseslint from 'typescript-eslint'
import rule from '../no-overlapping-props.mjs'

RuleTester.describe = describe
RuleTester.it = (name, fn) => it(name, fn, 30_000)

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: {
      ecmaFeatures: {jsx: true},
      projectService: {allowDefaultProject: ['overlapping-props.tsx']},
      tsconfigRootDir: fileURLToPath(new URL('../../../../', import.meta.url)),
    },
  },
})

const fixture = (code: string) => ({
  filename: path.join(fileURLToPath(new URL('../../../../', import.meta.url)), 'overlapping-props.tsx'),
  code: `import type * as React from 'react'; ${code}`,
})

ruleTester.run('no-overlapping-props', rule, {
  valid: [
    fixture(`type Props = React.ComponentPropsWithoutRef<'section'> & {variant?: 'info'}`),
    fixture(`type Props = Omit<React.ComponentPropsWithoutRef<'section'>, 'title'> & {title?: React.ReactNode}`),
    fixture(`
      type OwnProps = {title?: React.ReactNode; className?: string}
      type NativeProps = React.ComponentPropsWithoutRef<'section'>
      type Props = OwnProps & Omit<NativeProps, keyof OwnProps>
    `),
    fixture(`type Props = {title: string} | {title: React.ReactNode}`),
    fixture(`type Props = Pick<React.ComponentPropsWithoutRef<'div'>, 'id'> & {title?: React.ReactNode}`),
    fixture(`type Props<T extends {id: string}> = Omit<T, 'id'> & {id: number}`),
  ],
  invalid: [
    {
      ...fixture(`type Props = React.ComponentPropsWithoutRef<'section'> & {title?: React.ReactNode}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props = {title?: React.ReactNode} & React.ComponentPropsWithoutRef<'section'>`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`
        type NativeProps = React.ComponentPropsWithoutRef<'input'>
        type OwnProps = {size?: 'small' | 'large'; title?: React.ReactNode}
        type Props = NativeProps & OwnProps
      `),
      errors: [{messageId: 'overlap', data: {properties: '`size`, `title`'}}],
    },
    {
      ...fixture(`type Props = Omit<React.ComponentPropsWithoutRef<'div'>, 'id'> & {title?: React.ReactNode}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props = React.ComponentPropsWithoutRef<'div'> & {className?: string}`),
      errors: [{messageId: 'overlap', data: {properties: '`className`'}}],
    },
    {
      ...fixture(`type Props = React.HTMLAttributes<HTMLElement> & {title?: React.ReactNode} & {variant?: 'info'}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props = React.ComponentPropsWithRef<'section'> & {title?: React.ReactNode}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props = React.ComponentProps<'section'> & {title?: React.ReactNode}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props = ({kind: 'one'; title: string} | {kind: 'two'; id: string}) & {title?: React.ReactNode}`),
      errors: [{messageId: 'overlap', data: {properties: '`title`'}}],
    },
    {
      ...fixture(`type Props<T extends {id: string}> = T & {id: number}`),
      errors: [{messageId: 'overlap', data: {properties: '`id`'}}],
    },
  ],
})
