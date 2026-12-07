import stylelint from 'stylelint'

const ruleName = 'primer-react/component-layer'
const messages = stylelint.utils.ruleMessages(ruleName, {
  missing: 'Wrap component styles in `@layer primer.components.<Name>`',
})

// STYLE-01: a CSS Module declares `@layer primer.components.*`.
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
