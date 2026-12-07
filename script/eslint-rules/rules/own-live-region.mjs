import {selectorRule} from '../selector-rule.mjs'

export default selectorRule(
  'Disallow component-owned live regions (ADR-020)',
  'Use `AriaStatus`, `AriaAlert` or `announce()` from the shared live region',
  [
    "JSXAttribute[name.name='aria-live']",
    "Literal[value='aria-live']",
    "JSXAttribute[name.name='role'][value.value=/^(status|alert)$/]",
    "JSXAttribute[name.name='role'] > JSXExpressionContainer > Literal[value=/^(status|alert)$/]",
  ],
)
