// Rules the component API grader reads. `warnings` are on in eslint.config.mjs; the rest are
// evidence the grader enables only for its own run.
const selectorRule = (message, selectors) => ({
  meta: {type: 'suggestion', schema: [], messages: {found: message}},
  create: context =>
    Object.fromEntries(selectors.map(selector => [selector, node => context.report({node, messageId: 'found'})])),
})

const snapshotCall =
  "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']"
// expect(container…), expect(baseElement…), expect(document.body…), expect(asFragment()) or expect(render(…))
const renderTree = /^(?:container|baseElement|document\.body|asFragment\(\)|render\()/

const rules = {
  'element-type-check': selectorRule('Element type check couples a parent to its children', [
    "BinaryExpression[operator='==='] > MemberExpression.left[property.name='type']",
    "Identifier[name='isValidElement']",
  ]),
  'own-live-region': selectorRule('Use AriaStatus, AriaAlert or announce() instead of an own live region', [
    "JSXAttribute[name.name='aria-live']",
    "Literal[value='aria-live']",
    "JSXAttribute[name.name='role'][value.value=/^(status|alert)$/]",
    "JSXAttribute[name.name='role'] > JSXExpressionContainer > Literal[value=/^(status|alert)$/]",
  ]),
  'console-warning': selectorRule('Use warning() for development warnings', [
    "CallExpression[callee.object.name='console'][callee.property.name=/^(warn|error)$/]",
  ]),
  'responsive-value': selectorRule('Prefer getResponsiveAttributes() and CSS for responsive props', [
    "CallExpression[callee.name='useResponsiveValue']",
  ]),
  'custom-element': selectorRule('Custom element use', [
    "MemberExpression[object.name='customElements'][property.name='define']",
    "ImportDeclaration[source.value='@lit-labs/react']",
    "CallExpression[callee.name='createComponent']",
    'JSXOpeningElement > JSXIdentifier.name[name=/^[a-z]+-[a-z-]+$/]',
  ]),
  'render-tree-snapshot': {
    meta: {type: 'suggestion', schema: [], messages: {found: 'Snapshot a single element, not the render tree'}},
    create: context => ({
      [snapshotCall]: node => {
        const target = node.callee.object.arguments[0]
        if (target && renderTree.test(context.sourceCode.getText(target))) context.report({node, messageId: 'found'})
      },
    }),
  },
  'slot-lookup': selectorRule('Slot lookup', ['CallExpression[callee.name=/^(useSlots|isSlot)$/]']),
  'shared-live-region': selectorRule('Shared live region', [
    'JSXIdentifier[name=/^(AriaStatus|AriaAlert)$/]',
    'Identifier[name=/^(AriaStatus|AriaAlert|announce)$/]',
  ]),
  'warning-call': selectorRule('warning() call', ["CallExpression[callee.name='warning']"]),
  'responsive-attributes': selectorRule('getResponsiveAttributes() call', [
    "CallExpression[callee.name='getResponsiveAttributes']",
  ]),
  snapshot: selectorRule('Snapshot assertion', [snapshotCall]),
}

const plugin = {meta: {name: 'component-api'}, rules}

export const warnings = {
  source: {
    '@eslint-react/no-children-count': 'warn',
    '@eslint-react/no-children-for-each': 'warn',
    '@eslint-react/no-children-map': 'warn',
    '@eslint-react/no-children-only': 'warn',
    '@eslint-react/no-children-to-array': 'warn',
    '@eslint-react/no-clone-element': 'warn',
    'component-api/element-type-check': 'warn',
    'component-api/own-live-region': 'warn',
    'component-api/console-warning': 'warn',
    'component-api/responsive-value': 'warn',
    'component-api/custom-element': 'warn',
  },
  test: {'component-api/render-tree-snapshot': 'warn'},
}

export default plugin
