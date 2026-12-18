import type {Rule} from 'eslint'

// A rule that reports every node matching one of `selectors`.
export const selectorRule = (
  description: string,
  message: string,
  selectors: ReadonlyArray<string>,
): Rule.RuleModule => ({
  meta: {type: 'suggestion', docs: {description}, schema: [], messages: {found: message}},
  create(context) {
    const listeners: Rule.RuleListener = {}
    for (const selector of selectors) {
      listeners[selector] = (node: Rule.Node) => {
        context.report({node, messageId: 'found'})
      }
    }
    return listeners
  },
})
