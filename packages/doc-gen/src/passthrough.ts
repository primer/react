// eslint-disable-next-line import/no-namespace
import * as ts from 'typescript/ast'
import {SymbolFlags, type Checker, type Symbol as TSSymbol} from 'typescript/sync'
import {isThirdPartySource, type TypePrinterContext} from './type-printer'

export interface PassthroughContext extends TypePrinterContext {
  publicValueNames: Set<string> | undefined
}

export interface Passthrough {
  element: string
  url: string
}

const MAX_DEPTH = 10

/**
 * Derive where a component passes the props it doesn't declare itself:
 *
 * 1. Another public component's props written into the props type (`Omit<ButtonProps, 'variant'>`), see
 *    `publicComponentIn`, win over the element below.
 * 2. A component typed with an element as its first type argument (e.g. `PolymorphicForwardRefComponent<'a', Props>`
 *    or `<typeof TextInput, Props>`) passes through to that element.
 * 3. Otherwise the props type is searched, through intersections, local aliases, interface `extends`, and generic
 *    wrappers like `Omit<…>`, for the first of:
 *    - another public component's props (`ButtonProps`, when `Button` is exported from a public entry point)
 *    - an HTML element type argument (`React.ComponentPropsWithoutRef<'div'>`, `React.HTMLAttributes<HTMLDivElement>`)
 *    `Pick<…>` is skipped, since picking specific props isn't a passthrough.
 */
export function getPassthrough(
  context: PassthroughContext,
  componentName: string,
  componentNode: ts.Node,
): Passthrough | undefined {
  const node = resolveComponentNode(context.checker, componentNode)
  const finder = new PassthroughFinder(context, componentName, node.getSourceFile())
  const componentTypeNode = getComponentTypeNode(node)
  const propsTypeNode = getPropsTypeNode(context.checker, node, 0)

  return (
    firstDefined([propsTypeNode, componentTypeNode], typeNode => typeNode && finder.publicComponentIn(typeNode, 0)) ??
    (componentTypeNode && finder.fromElementTypeArgument(componentTypeNode)) ??
    (propsTypeNode && finder.fromTypeNode(propsTypeNode, 0)) ??
    // e.g. `const Option: React.FC<React.HTMLProps<HTMLOptionElement>> = props => …`
    (componentTypeNode && finder.fromTypeNode(componentTypeNode, 0))
  )
}

/**
 * Follow references to a component (`export {ButtonComponent as Button}`, `{Item}` in `Object.assign(Root, {Item})`)
 * to the expression or declaration that defines it
 */
function resolveComponentNode(checker: Checker, node: ts.Node): ts.Node {
  let current = node
  for (let depth = 0; depth < MAX_DEPTH; depth++) {
    const next = getReferencedComponentNode(checker, current)
    if (!next) {
      return current
    }
    current = next
  }
  return current
}

function getReferencedComponentNode(checker: Checker, node: ts.Node): ts.Node | undefined {
  if (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) {
    return node.initializer
  }

  if (ts.isExportAssignment(node)) {
    return node.expression
  }

  const symbol = ts.isShorthandPropertyAssignment(node)
    ? checker.getShorthandAssignmentValueSymbol(node)
    : ts.isExportSpecifier(node) || ts.isImportSpecifier(node) || ts.isImportClause(node)
      ? checker.getSymbolAtLocation(node.name ?? node)
      : ts.isIdentifier(node)
        ? checker.getSymbolAtLocation(node)
        : undefined
  const target = symbol && symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol

  return target?.valueDeclaration?.resolve()
}

/**
 * The type written for the component itself: an `as`/`satisfies` cast, or a variable's type annotation
 */
function getComponentTypeNode(componentNode: ts.Node): ts.TypeNode | undefined {
  if (ts.isAsExpression(componentNode) || ts.isSatisfiesExpression(componentNode)) {
    return componentNode.type
  }

  const {parent} = componentNode
  return ts.isVariableDeclaration(parent) ? parent.type : undefined
}

/**
 * The type node written for a component's props, following wrappers like `forwardRef(…)` and `Object.assign(…)`
 */
function getPropsTypeNode(checker: Checker, node: ts.Node, depth: number): ts.TypeNode | undefined {
  if (depth > MAX_DEPTH) {
    return undefined
  }

  if (ts.isFunctionLikeDeclaration(node)) {
    return node.parameters.at(0)?.type
  }

  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) {
    return getPropsTypeNode(checker, node.expression, depth + 1)
  }

  if (ts.isCallExpression(node)) {
    // `forwardRef<Ref, Props>(…)`
    const propsTypeArgument = node.typeArguments?.at(1)
    const firstArgument = node.arguments.at(0)
    return propsTypeArgument ?? (firstArgument && getPropsTypeNode(checker, firstArgument, depth + 1))
  }

  if (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) {
    return node.initializer && getPropsTypeNode(checker, node.initializer, depth + 1)
  }

  const symbol = ts.isShorthandPropertyAssignment(node)
    ? checker.getShorthandAssignmentValueSymbol(node)
    : ts.isIdentifier(node)
      ? checker.getSymbolAtLocation(node)
      : undefined
  const target = symbol && symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  const declaration = target?.valueDeclaration?.resolve()

  return declaration && getPropsTypeNode(checker, declaration, depth + 1)
}

class PassthroughFinder {
  private readonly checker: Checker
  private readonly publicSymbols: Set<TSSymbol> | undefined
  private readonly publicValueNames: Set<string> | undefined
  private readonly htmlTags: Map<string, TSSymbol | undefined>
  /** The documented component's name without dots (`ActionListItem`), so its own props don't count */
  private readonly ownName: string

  constructor(context: PassthroughContext, componentName: string, sourceFile: ts.SourceFile) {
    this.ownName = componentName.replaceAll('.', '')
    this.checker = context.checker
    this.publicSymbols = context.publicSymbols
    this.publicValueNames = context.publicValueNames
    this.htmlTags = getHTMLTags(context.checker, sourceFile)
  }

  fromTypeNode(node: ts.TypeNode | ts.ExpressionWithTypeArguments, depth: number): Passthrough | undefined {
    if (depth > MAX_DEPTH) {
      return undefined
    }

    if (ts.isParenthesizedTypeNode(node)) {
      return this.fromTypeNode(node.type, depth + 1)
    }

    if (ts.isIntersectionTypeNode(node)) {
      return firstDefined(node.types, member => this.fromTypeNode(member, depth + 1))
    }

    if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
      return this.fromReference(node, depth)
    }

    return undefined
  }

  /**
   * Another public component's props written into this component's props type, e.g. `Omit<ButtonProps, 'variant'>`
   * or `PolymorphicForwardRefComponent<'button', ActionMenuButtonProps>` with `ActionMenuButtonProps = ButtonProps`.
   * Searches intersections and type arguments, and aliases that only rename or wrap another type, so the
   * component's own props declarations (`ButtonProps = {…} & ButtonBaseProps`) aren't searched.
   */
  publicComponentIn(node: ts.TypeNode, depth: number): Passthrough | undefined {
    if (depth > MAX_DEPTH) {
      return undefined
    }

    if (ts.isParenthesizedTypeNode(node)) {
      return this.publicComponentIn(node.type, depth + 1)
    }

    if (ts.isIntersectionTypeNode(node)) {
      return firstDefined(node.types, member => this.publicComponentIn(member, depth + 1))
    }

    if (!ts.isTypeReferenceNode(node)) {
      return undefined
    }

    const symbol = this.getTargetSymbol(node.typeName)
    if (!symbol || isPick(symbol)) {
      return undefined
    }

    const component = this.getPublicComponentForProps(symbol)
    if (component) {
      return componentPassthrough(component)
    }

    const aliasDeclaration = symbol.declarations
      .map(handle => handle.resolve())
      .filter(node => node !== undefined)
      .find(ts.isTypeAliasDeclaration)
    const aliasedReference =
      aliasDeclaration &&
      !isThirdPartySource(aliasDeclaration.getSourceFile()) &&
      ts.isTypeReferenceNode(aliasDeclaration.type)
        ? aliasDeclaration.type
        : undefined

    return (
      firstDefined(node.typeArguments ?? [], typeArgument => this.publicComponentIn(typeArgument, depth + 1)) ??
      (aliasedReference && this.publicComponentIn(aliasedReference, depth + 1))
    )
  }

  /**
   * `Component<'a', …>` or `Component<typeof Other, …>`
   */
  fromElementTypeArgument(node: ts.TypeNode): Passthrough | undefined {
    if (ts.isIntersectionTypeNode(node)) {
      return firstDefined(node.types, member => this.fromElementTypeArgument(member))
    }

    const firstTypeArgument = ts.isTypeReferenceNode(node) ? node.typeArguments?.at(0) : undefined
    if (!firstTypeArgument) {
      return undefined
    }

    if (ts.isTypeQueryNode(firstTypeArgument)) {
      const symbol = this.getTargetSymbol(firstTypeArgument.exprName)
      const name = firstTypeArgument.exprName.getText()
      return symbol && name !== this.ownName && this.publicSymbols?.has(symbol) && this.publicValueNames?.has(name)
        ? componentPassthrough(name)
        : undefined
    }

    return this.getElementTag(firstTypeArgument)
  }

  private fromReference(
    node: ts.TypeReferenceNode | ts.ExpressionWithTypeArguments,
    depth: number,
  ): Passthrough | undefined {
    const name = ts.isTypeReferenceNode(node) ? node.typeName : node.expression
    const symbol = ts.isIdentifier(name) || ts.isQualifiedName(name) ? this.getTargetSymbol(name) : undefined
    if (!symbol) {
      return undefined
    }

    if (isPick(symbol)) {
      return undefined
    }

    const component = this.getPublicComponentForProps(symbol)
    if (component) {
      return componentPassthrough(component)
    }

    // Ordered so `Omit<React.ComponentPropsWithoutRef<'section'>, 'title'>` finds `section`, not the `title` key
    const firstTypeArgument = node.typeArguments?.at(0)
    const otherTypeArguments = node.typeArguments?.slice(1) ?? []
    return (
      (firstTypeArgument && this.getElementTag(firstTypeArgument)) ??
      this.fromLocalDeclaration(symbol, depth) ??
      // Generic wrappers such as `Omit<Props, 'x'>` or `React.PropsWithChildren<Props>`
      (firstTypeArgument && this.fromTypeNode(firstTypeArgument, depth + 1)) ??
      // e.g. `PolymorphicProps<As, 'a', OwnProps>` or `React.DetailedHTMLProps<…, HTMLDivElement>`
      firstDefined(otherTypeArguments, typeArgument => this.getElementTag(typeArgument))
    )
  }

  private fromLocalDeclaration(symbol: TSSymbol, depth: number): Passthrough | undefined {
    const declaration = symbol.declarations.at(0)?.resolve()
    if (!declaration || isThirdPartySource(declaration.getSourceFile())) {
      return undefined
    }

    if (ts.isTypeAliasDeclaration(declaration)) {
      return this.fromTypeNode(declaration.type, depth + 1)
    }

    if (ts.isInterfaceDeclaration(declaration)) {
      const heritageTypes = declaration.heritageClauses?.flatMap(clause => clause.types) ?? []
      return firstDefined(heritageTypes, heritage => this.fromTypeNode(heritage, depth + 1))
    }

    return undefined
  }

  /**
   * `ButtonProps` -> `Button`, when both are exported from a public entry point
   */
  private getPublicComponentForProps(symbol: TSSymbol): string | undefined {
    const name = symbol.name
    if (!this.publicSymbols?.has(symbol) || !name.endsWith('Props')) {
      return undefined
    }

    const componentName = name.slice(0, -'Props'.length)
    const isOtherPublicComponent = componentName !== this.ownName && this.publicValueNames?.has(componentName)
    return isOtherPublicComponent ? componentName : undefined
  }

  /**
   * `'div'` or `HTMLDivElement` -> `div`
   */
  private getElementTag(node: ts.TypeNode): Passthrough | undefined {
    if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal) && this.htmlTags.has(node.literal.text)) {
      return elementPassthrough(node.literal.text)
    }

    if (ts.isTypeReferenceNode(node)) {
      const symbol = this.getTargetSymbol(node.typeName)
      const tag = Array.from(this.htmlTags).find(([, elementSymbol]) => elementSymbol && elementSymbol === symbol)?.[0]
      return tag ? elementPassthrough(tag) : undefined
    }

    return undefined
  }

  private getTargetSymbol(name: ts.EntityName): TSSymbol | undefined {
    const symbol = this.checker.getSymbolAtLocation(name)
    return symbol && symbol.flags & SymbolFlags.Alias ? this.checker.getAliasedSymbol(symbol) : symbol
  }
}

const htmlTagsCache = new WeakMap<Checker, Map<string, TSSymbol | undefined>>()

/**
 * HTML tag names mapped to their specific element interface (e.g. `div` -> `HTMLDivElement`), from the DOM lib's
 * `HTMLElementTagNameMap`. The first tag listed for an interface wins (`h1` for `HTMLHeadingElement`), and tags
 * that only use the generic `HTMLElement` don't map to an interface.
 */
function getHTMLTags(checker: Checker, sourceFile: ts.SourceFile): Map<string, TSSymbol | undefined> {
  const cached = htmlTagsCache.get(checker)
  if (cached) {
    return cached
  }

  const tagNameMap = checker
    .getSymbolsInScope(sourceFile, SymbolFlags.Interface)
    .find(symbol => symbol.name === 'HTMLElementTagNameMap')

  const tags = new Map<string, TSSymbol | undefined>()
  for (const tag of tagNameMap ? checker.getDeclaredTypeOfSymbol(tagNameMap).getProperties() : []) {
    const elementSymbol = checker.getTypeOfSymbol(tag).getSymbol()
    const isSpecific = elementSymbol?.name !== 'HTMLElement'
    const alreadyMapped = Array.from(tags.values()).includes(elementSymbol)
    tags.set(tag.name, isSpecific && !alreadyMapped ? elementSymbol : undefined)
  }

  htmlTagsCache.set(checker, tags)
  return tags
}

/**
 * `Pick<Props, 'a'>` takes specific props, so the rest of `Props` isn't passed through
 */
function isPick(symbol: TSSymbol): boolean {
  return (
    symbol.name === 'Pick' &&
    symbol.declarations.every(d => {
      const declaration = d.resolve()
      return declaration && isThirdPartySource(declaration.getSourceFile())
    })
  )
}

function elementPassthrough(tag: string): Passthrough {
  return {element: tag, url: `https://developer.mozilla.org/en-US/docs/Web/HTML/Element/${tag}#attributes`}
}

function componentPassthrough(componentName: string): Passthrough {
  return {element: componentName, url: `/react/${componentName}`}
}

function firstDefined<T, R>(items: readonly T[], callback: (item: T) => R | undefined): R | undefined {
  for (const item of items) {
    const result = callback(item)
    if (result !== undefined) {
      return result
    }
  }
  return undefined
}
