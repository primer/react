import {selectorRule} from '../selector-rule.mjs'

export default selectorRule(
  'Disallow console.warn and console.error in components',
  'Use `warning()` from `utils/warning` for development warnings',
  ["CallExpression[callee.object.name='console'][callee.property.name=/^(warn|error)$/]"],
)
