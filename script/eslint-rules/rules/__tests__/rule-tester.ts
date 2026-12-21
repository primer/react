import {describe, it} from 'vitest'
import {RuleTester} from 'eslint'
import tseslint from 'typescript-eslint'

RuleTester.describe = describe
RuleTester.it = it

export const ruleTester = new RuleTester({
  languageOptions: {parser: tseslint.parser, parserOptions: {ecmaFeatures: {jsx: true}}},
})
export const error = {messageId: 'found'}
