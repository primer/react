// Repository ESLint rules, registered as `primer-local` in eslint.config.mjs.
const selectorRule = (description, message, selectors) => ({
  meta: {type: 'suggestion', docs: {description}, schema: [], messages: {found: message}},
  create: context =>
    Object.fromEntries(selectors.map(selector => [selector, node => context.report({node, messageId: 'found'})])),
})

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
    create(context) {
      // `render` and its import aliases, such as `render as HTMLRender`.
      const renders = new Set(['render'])
      const treeProps = new Set(['container', 'baseElement'])
      const name = node => (node.type === 'Identifier' ? node.name : null)
      const prop = node => (node.type === 'MemberExpression' ? name(node.property) : null)
      // container, x.container, document.body, asFragment(), x.asFragment() or render(…)
      const isRenderTree = node => {
        if (node.type === 'Identifier') return treeProps.has(node.name)
        if (node.type === 'MemberExpression')
          return treeProps.has(prop(node)) || (name(node.object) === 'document' && prop(node) === 'body')
        if (node.type === 'CallExpression')
          return [name(node.callee), prop(node.callee)].includes('asFragment') || renders.has(name(node.callee))
        return false
      }
      return {
        ImportSpecifier: node => {
          if (name(node.imported) === 'render') renders.add(node.local.name)
        },
        "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']":
          node => {
            const target = node.callee.object.arguments[0]
            if (target && isRenderTree(target)) context.report({node, messageId: 'found'})
          },
      }
    },
  },
}

export default {meta: {name: 'primer-local'}, rules}
