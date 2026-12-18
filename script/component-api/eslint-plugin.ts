// @ts-nocheck: Migrated from JavaScript without changing its runtime behavior.
// Evidence-only rules for the grader. The repo's component rules are in script/eslint-rules/.
const selectorRule = (message, selectors) => ({
  meta: {type: 'suggestion', schema: [], messages: {found: message}},
  create: context =>
    Object.fromEntries(selectors.map(selector => [selector, node => context.report({node, messageId: 'found'})])),
})

const snapshotCall =
  "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']"

const rules = {
  'responsive-value': selectorRule('Prefer getResponsiveAttributes() and CSS for responsive props', [
    "CallExpression[callee.name='useResponsiveValue']",
  ]),
  'custom-element': selectorRule('Custom element use', [
    "MemberExpression[object.name='customElements'][property.name='define']",
    "ImportDeclaration[source.value='@lit-labs/react']",
    "CallExpression[callee.name='createComponent']",
    'JSXOpeningElement > JSXIdentifier.name[name=/^[a-z]+-[a-z-]+$/]',
  ]),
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

export default plugin
