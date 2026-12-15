// A rule that reports every node matching one of `selectors`.
export const selectorRule = (description, message, selectors) => ({
  meta: {type: 'suggestion', docs: {description}, schema: [], messages: {found: message}},
  create: context =>
    Object.fromEntries(selectors.map(selector => [selector, node => context.report({node, messageId: 'found'})])),
})
