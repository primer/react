import rule from '../element-type-check.mjs'
import {error, ruleTester} from './rule-tester.mjs'

ruleTester.run('element-type-check', rule, {
  valid: ['const slots = useSlots(children, {icon: Icon})', "if (event.type === 'click') {}"],
  invalid: [
    {code: 'if (child.type === Item) {}', errors: [error]},
    {code: 'if (React.isValidElement(child)) {}', errors: [error]},
  ],
})
