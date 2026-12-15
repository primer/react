import {selectorRule} from '../selector-rule.mjs'

export default selectorRule(
  'Disallow checking child element types',
  'Checking `child.type` or `isValidElement` breaks wrapped children; use slots or context',
  [
    "BinaryExpression[operator='==='][right.type!='Literal'] > MemberExpression.left[property.name='type']",
    "Identifier[name='isValidElement']",
  ],
)
