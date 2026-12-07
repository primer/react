// Repository ESLint rules, registered as `primer-local` in eslint.config.mjs.
const selectorRule = (description, message, selectors) => ({
  meta: {type: 'suggestion', docs: {description}, schema: [], messages: {found: message}},
  create: context =>
    Object.fromEntries(selectors.map(selector => [selector, node => context.report({node, messageId: 'found'})])),
})

// expect(container…), expect(baseElement…), expect(document.body…), expect(asFragment()) or expect(render(…))
const renderTree = /^(?:container|baseElement|document\.body|asFragment\(\)|render\()/

export const rules = {
  'own-live-region': selectorRule(
    'Disallow component-owned live regions (ADR-020)',
    'Use `AriaStatus`, `AriaAlert` or `announce()` from the shared live region',
    [
      "JSXAttribute[name.name='aria-live']",
      "Literal[value='aria-live']",
      "JSXAttribute[name.name='role'][value.value=/^(status|alert)$/]",
      "JSXAttribute[name.name='role'] > JSXExpressionContainer > Literal[value=/^(status|alert)$/]",
    ],
  ),
  'console-warning': selectorRule(
    'Disallow console.warn and console.error in components',
    'Use `warning()` from `utils/warning` for development warnings',
    ["CallExpression[callee.object.name='console'][callee.property.name=/^(warn|error)$/]"],
  ),
  'element-type-check': selectorRule(
    'Disallow checking child element types',
    'Checking `child.type` or `isValidElement` breaks wrapped children; use slots or context',
    [
      "BinaryExpression[operator='==='][right.type!='Literal'] > MemberExpression.left[property.name='type']",
      "Identifier[name='isValidElement']",
    ],
  ),
  'render-tree-snapshot': {
    meta: {
      type: 'suggestion',
      docs: {description: 'Disallow snapshots of the whole render tree'},
      schema: [],
      messages: {found: 'Snapshot a single element, or assert on behavior, instead of the render tree'},
    },
    create: context => ({
      "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']": node => {
        const target = node.callee.object.arguments[0]
        if (target && renderTree.test(context.sourceCode.getText(target))) context.report({node, messageId: 'found'})
      },
    }),
  },
}

export default {meta: {name: 'primer-local'}, rules}
