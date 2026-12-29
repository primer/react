import rule from '../own-live-region.ts'
import {error, ruleTester} from './rule-tester.ts'

ruleTester.run('own-live-region', rule, {
  valid: ['<AriaStatus>Saved</AriaStatus>', '// aria-live in a comment\nconst a = 1', '<div role="dialog" />'],
  invalid: [
    {code: '<div aria-live="polite" />', errors: [error]},
    {code: '<div role="alert" />', errors: [error]},
    {code: "<div role={'status'} />", errors: [error]},
    {code: "el.setAttribute('aria-live', 'polite')", errors: [error]},
  ],
})
