import type {Rule} from 'eslint'
import type {Node} from 'estree'

const rule: Rule.RuleModule = {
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
    const name = (node: Node) => {
      return node.type === 'Identifier' ? node.name : null
    }
    const prop = (node: Node) => {
      return node.type === 'MemberExpression' ? name(node.property) : null
    }
    // container, x.container, document.body, asFragment(), x.asFragment() or render(…)
    const isRenderTree = (node: Node) => {
      if (node.type === 'Identifier') {
        return treeProps.has(node.name)
      }
      if (node.type === 'MemberExpression') {
        const property = prop(node)
        return (
          property !== null && (treeProps.has(property) || (name(node.object) === 'document' && property === 'body'))
        )
      }
      if (node.type === 'CallExpression') {
        const callee = name(node.callee)
        return callee === 'asFragment' || prop(node.callee) === 'asFragment' || (callee !== null && renders.has(callee))
      }
      return false
    }
    return {
      ImportSpecifier: node => {
        if (name(node.imported) === 'render') {
          renders.add(node.local.name)
        }
      },
      "CallExpression[callee.property.name=/^toMatch(Inline)?Snapshot$/][callee.object.callee.name='expect']": (
        node: Rule.Node,
      ) => {
        if (
          node.type !== 'CallExpression' ||
          node.callee.type !== 'MemberExpression' ||
          node.callee.object.type !== 'CallExpression'
        ) {
          return
        }
        const target = node.callee.object.arguments.at(0)
        if (target && isRenderTree(target)) {
          context.report({node, messageId: 'found'})
        }
      },
    }
  },
}

export default rule
