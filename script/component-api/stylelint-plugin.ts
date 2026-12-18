// @ts-nocheck: Migrated from JavaScript without changing its runtime behavior.
import stylelint from 'stylelint'

const ruleName = 'primer-react/component-layer'
const messages = stylelint.utils.ruleMessages(ruleName, {
  missing: 'Wrap component styles in `@layer primer.components.<Name>`',
})

const rule = enabled => (root, result) => {
  if (!enabled) return
  let found = false
  root.walkAtRules('layer', atRule => {
    if (/^primer\.components\./.test(atRule.params)) found = true
  })
  if (!found) stylelint.utils.report({ruleName, result, node: root, message: messages.missing})
}
rule.ruleName = ruleName
rule.messages = messages

export default stylelint.createPlugin(ruleName, rule)
