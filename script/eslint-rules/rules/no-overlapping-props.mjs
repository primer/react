export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require overlapping properties to be omitted before intersecting prop types',
      requiresTypeChecking: true,
    },
    schema: [],
    messages: {
      overlap:
        'Overlapping properties: {{properties}}. Use Omit to remove them from the inherited type before intersecting with component-owned props.',
    },
  },
  create(context) {
    const {program, esTreeNodeToTSNodeMap} = context.sourceCode.parserServices
    if (!program || !esTreeNodeToTSNodeMap) {
      throw new Error('primer-local/no-overlapping-props requires TypeScript parser services with type information')
    }

    const checker = program.getTypeChecker()
    const propertiesOf = type =>
      type.isUnion()
        ? type.types.flatMap(propertiesOf)
        : checker.getPropertiesOfType(checker.getApparentType(type)).map(property => property.name)

    return {
      TSIntersectionType(node) {
        const seen = new Set()
        const overlaps = new Set()
        for (const constituent of node.types) {
          const type = checker.getTypeAtLocation(esTreeNodeToTSNodeMap.get(constituent))
          for (const property of new Set(propertiesOf(type))) {
            if (seen.has(property)) overlaps.add(property)
            seen.add(property)
          }
        }
        if (overlaps.size > 0) {
          context.report({
            node,
            messageId: 'overlap',
            data: {
              properties: [...overlaps]
                .sort()
                .map(property => `\`${property}\``)
                .join(', '),
            },
          })
        }
      },
    }
  },
}
