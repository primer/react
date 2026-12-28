import stylelint from 'stylelint'

const ruleName = 'primer-react/component-layer'
const messages = stylelint.utils.ruleMessages(ruleName, {
  missing: 'Wrap component styles in `@layer primer.components.<Name>`',
})

const rule: stylelint.Rule<boolean, unknown, typeof messages> = enabled => {
  return (root, result) => {
    if (!enabled) {
      return
    }
    const layers: Array<string> = []
    root.walkAtRules('layer', atRule => {
      layers.push(atRule.params)
    })
    if (!layers.some(layer => /^primer\.components\./.test(layer))) {
      stylelint.utils.report({ruleName, result, node: root, message: messages.missing})
    }
  }
}
rule.ruleName = ruleName
rule.messages = messages

export default stylelint.createPlugin(ruleName, rule)
