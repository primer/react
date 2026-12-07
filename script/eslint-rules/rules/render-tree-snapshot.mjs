export default {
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
      "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']": node => {
        const target = node.callee.object.arguments[0]
        if (target && isRenderTree(target)) context.report({node, messageId: 'found'})
      },
    }
  },
}
