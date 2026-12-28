import rule from '../console-warning.ts'
import {error, ruleTester} from './rule-tester.ts'

ruleTester.run('console-warning', rule, {
  valid: ["warning(true, 'bad')", "console.log('ok')"],
  invalid: [
    {code: "console.warn('bad')", errors: [error]},
    {code: "console.error('bad')", errors: [error]},
  ],
})
