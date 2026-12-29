import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'

const TYPE_FORMAT_FLAGS = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope

const PLACEHOLDER_PREFIX = 'DOC_GEN_EXPANDED_ALIAS_'

const typePrinter = ts.createPrinter({removeComments: true})

export interface TypePrinterContext {
  checker: ts.TypeChecker
  /**
   * Symbols exported from the package's public entry points. `undefined` when they can't be determined,
   * in which case every alias name is kept as written.
   */
  publicSymbols: Set<ts.Symbol> | undefined
}

export function isThirdPartySource(sourceFile: ts.SourceFile): boolean {
  // TypeScript normalizes file names to forward slashes on every platform
  return sourceFile.fileName.includes('/node_modules/')
}

export function isDerivableSource(sourceFile: ts.SourceFile): boolean {
  if (!isThirdPartySource(sourceFile)) {
    return true
  }

  const packagePath = sourceFile.fileName.slice(
    sourceFile.fileName.lastIndexOf('/node_modules/') + '/node_modules/'.length,
  )

  return ['@primer/behaviors/', '@github/relative-time-element/'].some(packageName =>
    packagePath.startsWith(packageName),
  )
}

/**
 * Print a type through the checker, without truncation
 */
export function printResolvedType(checker: ts.TypeChecker, type: ts.Type): string {
  return checker.typeToString(type, undefined, TYPE_FORMAT_FLAGS)
}

/**
 * Print a type node as written (keeping `typeof X`, public alias names, and quote style), or return `undefined`
 * when it should be printed from the checker's resolved type instead.
 *
 * - Type lookups (`Props['key']`, `keyof typeof MAP`) return `undefined` so the checker resolves them, except
 *   lookups into third-party types that don't resolve to plain primitives (`React.CSSProperties['maxWidth']`).
 * - A bare generic parameter (e.g. a polymorphic `as?: As`) prints as its constraint, or else its default.
 * - Aliases that aren't exported from a public entry point are replaced by what they stand for.
 */
export function printTypeNode(
  context: TypePrinterContext,
  typeNode: ts.TypeNode,
  expanding: ReadonlySet<ts.Declaration> = new Set(),
): string | undefined {
  if (containsTypeLookup(typeNode) && !isOpaqueThirdPartyLookup(context.checker, typeNode)) {
    return undefined
  }

  const typeParameter = getReferencedTypeParameter(context.checker, typeNode)
  if (typeParameter) {
    const constraint =
      typeParameter.constraint ?? getConditionalConstraint(context.checker, typeParameter) ?? typeParameter.default
    return constraint ? printTypeNode(context, constraint, expanding) : undefined
  }

  const expansions: string[] = []
  const result = ts.transform(typeNode, [
    transformContext => root => {
      const visit = (node: ts.Node): ts.Node => {
        const expansion = ts.isTypeReferenceNode(node) ? expandInternalAlias(context, node, expanding) : undefined

        if (expansion === undefined) {
          return ts.visitEachChild(node, visit, transformContext)
        }

        expansions.push(expansion)
        const placeholder = ts.factory.createTypeReferenceNode(`${PLACEHOLDER_PREFIX}${expansions.length - 1}`)
        return needsParentheses(node) ? ts.factory.createParenthesizedType(placeholder) : placeholder
      }

      return ts.visitNode(root, visit) as ts.TypeNode
    },
  ])

  let printed = typePrinter.printNode(ts.EmitHint.Unspecified, result.transformed[0], typeNode.getSourceFile())
  result.dispose()

  for (const [index, expansion] of expansions.entries()) {
    printed = printed.replace(`${PLACEHOLDER_PREFIX}${index}`, expansion)
  }

  return printed.split(/\s+/).join(' ')
}

/**
 * When `node` references an internal alias (see `isInternalAlias`), return the text to print in its place.
 * Aliases of a plain type print their declared type. Generic aliases, and aliases of a generic application
 * such as `Exclude<…>`, print the checker's resolved type.
 */
function expandInternalAlias(
  context: TypePrinterContext,
  node: ts.TypeReferenceNode,
  expanding: ReadonlySet<ts.Declaration>,
): string | undefined {
  const symbol = getTargetSymbol(context.checker, node.typeName)
  const aliasDeclaration = symbol?.declarations?.find(ts.isTypeAliasDeclaration)

  if (!aliasDeclaration || !isInternalAlias(context, symbol) || expanding.has(aliasDeclaration)) {
    return undefined
  }

  const resolved = () =>
    context.checker.typeToString(
      context.checker.getTypeFromTypeNode(node),
      undefined,
      TYPE_FORMAT_FLAGS | ts.TypeFormatFlags.InTypeAlias,
    )
  const aliasesGenericApplication = ts.isTypeReferenceNode(aliasDeclaration.type) && aliasDeclaration.type.typeArguments

  if (aliasDeclaration.typeParameters || aliasesGenericApplication) {
    return resolved()
  }

  return printTypeNode(context, aliasDeclaration.type, new Set([...expanding, aliasDeclaration])) ?? resolved()
}

/**
 * A type alias from a derivable source that isn't exported from a public entry point
 */
function isInternalAlias(context: TypePrinterContext, symbol: ts.Symbol | undefined): boolean {
  const aliasDeclaration = symbol?.declarations?.find(ts.isTypeAliasDeclaration)

  return Boolean(
    symbol &&
      aliasDeclaration &&
      context.publicSymbols &&
      !context.publicSymbols.has(symbol) &&
      isDerivableSource(aliasDeclaration.getSourceFile()),
  )
}

function getTargetSymbol(checker: ts.TypeChecker, name: ts.EntityName): ts.Symbol | undefined {
  const symbol = checker.getSymbolAtLocation(name)
  return symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
}

/**
 * An expanded alias may be a union or function, so wrap it where those would otherwise bind differently
 */
function needsParentheses(node: ts.Node): boolean {
  const {parent} = node
  return (
    ts.isArrayTypeNode(parent) ||
    ts.isTypeOperatorNode(parent) ||
    ts.isIndexedAccessTypeNode(parent) ||
    ts.isIntersectionTypeNode(parent) ||
    ts.isOptionalTypeNode(parent) ||
    ts.isRestTypeNode(parent)
  )
}

/**
 * A lookup like `React.CSSProperties['maxWidth']` resolves to a third-party alias (`MaxWidth<string | number>`) or
 * a long union, so it reads better as written. Lookups that resolve to primitives or literals (`string`) don't.
 */
function isOpaqueThirdPartyLookup(checker: ts.TypeChecker, node: ts.TypeNode): boolean {
  if (!ts.isIndexedAccessTypeNode(node) || !ts.isTypeReferenceNode(node.objectType)) {
    return false
  }

  const objectDeclaration = checker.getSymbolAtLocation(node.objectType.typeName)?.declarations?.at(0)
  if (!objectDeclaration || !isThirdPartySource(objectDeclaration.getSourceFile())) {
    return false
  }

  const resolved = checker.getTypeFromTypeNode(node)
  const primitiveFlags =
    ts.TypeFlags.StringLike |
    ts.TypeFlags.NumberLike |
    ts.TypeFlags.BooleanLike |
    ts.TypeFlags.Null |
    ts.TypeFlags.Undefined
  return (resolved.isUnion() ? resolved.types : [resolved]).some(member => !(member.flags & primitiveFlags))
}

function isTypeLookup(node: ts.Node): boolean {
  return (
    ts.isIndexedAccessTypeNode(node) || (ts.isTypeOperatorNode(node) && node.operator === ts.SyntaxKind.KeyOfKeyword)
  )
}

function containsTypeLookup(node: ts.Node): boolean {
  return isTypeLookup(node) || (ts.forEachChild(node, containsTypeLookup) ?? false)
}

/**
 * For a polymorphic `as?: As`, the element rendered when `as` isn't passed: the single string literal the prop
 * resolves to for this component (`'div'` in `ForwardRefComponent<'div', Props>`), or the default of the
 * component's own type parameter (`<As extends React.ElementType = 'a'>`). Printed like a JSDoc `@default "a"`.
 */
export function getDefaultElement(
  checker: ts.TypeChecker,
  declaration: ts.Declaration,
  resolvedType: ts.Type,
): string | undefined {
  const declaredType =
    (ts.isPropertySignature(declaration) || ts.isPropertyDeclaration(declaration)) && declaration.type
  if (!declaredType || !getReferencedTypeParameter(checker, declaredType)) {
    return undefined
  }

  const elements = (resolvedType.isUnion() ? resolvedType.types : [resolvedType]).filter(
    member => !(member.flags & ts.TypeFlags.Undefined),
  )
  const element = elements.length === 1 ? elements.at(0) : undefined
  const defaultElement = element?.isTypeParameter() ? checker.getDefaultFromTypeParameter(element) : element

  return defaultElement?.isStringLiteral() ? JSON.stringify(defaultElement.value) : undefined
}

/**
 * Whether a prop is declared as a bare generic parameter, like a polymorphic `as?: As`
 */
export function declaresTypeParameter(checker: ts.TypeChecker, declaration: ts.Declaration): boolean {
  const declaredType =
    (ts.isPropertySignature(declaration) || ts.isPropertyDeclaration(declaration)) && declaration.type
  return Boolean(declaredType && getReferencedTypeParameter(checker, declaredType))
}

/**
 * A type parameter without a declared constraint, but checked in a conditional within its own declaration
 * (`E extends React.ElementType ? … : never`), is constrained by that check
 */
function getConditionalConstraint(
  checker: ts.TypeChecker,
  typeParameter: ts.TypeParameterDeclaration,
): ts.TypeNode | undefined {
  const typeParameterSymbol = checker.getSymbolAtLocation(typeParameter.name)

  const find = (node: ts.Node): ts.TypeNode | undefined => {
    if (
      ts.isConditionalTypeNode(node) &&
      ts.isTypeReferenceNode(node.checkType) &&
      checker.getSymbolAtLocation(node.checkType.typeName) === typeParameterSymbol
    ) {
      return node.extendsType
    }
    return ts.forEachChild(node, find)
  }

  return find(typeParameter.parent)
}

function getReferencedTypeParameter(
  checker: ts.TypeChecker,
  typeNode: ts.TypeNode,
): ts.TypeParameterDeclaration | undefined {
  if (!ts.isTypeReferenceNode(typeNode) || typeNode.typeArguments) {
    return undefined
  }

  return checker.getSymbolAtLocation(typeNode.typeName)?.declarations?.find(ts.isTypeParameterDeclaration)
}

interface PublicApi {
  symbols: Set<ts.Symbol>
  /** Names of exported values, as exported (e.g. `Button` for `export {ButtonComponent as Button}`) */
  valueNames: Set<string>
}

const publicApiCache = new WeakMap<ts.Program, Map<string, PublicApi | undefined>>()

/**
 * Collect the symbols exported from the public entry points of the package containing `fileName`.
 *
 * Entry points are the `types` paths in the package.json `exports`, mapped back to source through the outDir and
 * rootDir of the package's declaration build config (`tsconfig.build.json`, or `tsconfig.json`).
 */
export function getPublicSymbols(program: ts.Program, fileName: string): Set<ts.Symbol> | undefined {
  return getPublicApi(program, fileName)?.symbols
}

/**
 * The names of values (e.g. components) exported from the public entry points, see `getPublicSymbols`
 */
export function getPublicValueNames(program: ts.Program, fileName: string): Set<string> | undefined {
  return getPublicApi(program, fileName)?.valueNames
}

function getPublicApi(program: ts.Program, fileName: string): PublicApi | undefined {
  const packageDir = findPackageDir(path.dirname(fileName))
  if (!packageDir) {
    return undefined
  }

  const programCache = publicApiCache.get(program) ?? new Map<string, PublicApi | undefined>()
  publicApiCache.set(program, programCache)

  if (!programCache.has(packageDir)) {
    programCache.set(packageDir, collectPublicApi(program, packageDir))
  }

  return programCache.get(packageDir)
}

function collectPublicApi(program: ts.Program, packageDir: string): PublicApi | undefined {
  const entrySourceFiles = getEntryPointSourceFiles(program, packageDir)
  if (entrySourceFiles.length === 0) {
    return undefined
  }

  const checker = program.getTypeChecker()
  const publicApi: PublicApi = {symbols: new Set(), valueNames: new Set()}

  for (const sourceFile of entrySourceFiles) {
    const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
    for (const exported of moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : []) {
      const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
      publicApi.symbols.add(target)
      if (target.flags & ts.SymbolFlags.Value) {
        publicApi.valueNames.add(exported.getName())
      }
    }
  }

  return publicApi
}

function getEntryPointSourceFiles(program: ts.Program, packageDir: string): ts.SourceFile[] {
  const buildConfig = readBuildConfig(packageDir)
  const {outDir, rootDir} = buildConfig?.options ?? {}
  if (!outDir || !rootDir) {
    return []
  }

  return getExportedTypesPaths(packageDir).flatMap(typesPath => {
    const relativeSourcePath = path.relative(outDir, path.resolve(packageDir, typesPath)).replace(/\.d\.ts$/, '')
    const sourceFile = ['.ts', '.tsx']
      .map(extension => program.getSourceFile(path.join(rootDir, `${relativeSourcePath}${extension}`)))
      .find(Boolean)
    return sourceFile ? [sourceFile] : []
  })
}

function readBuildConfig(packageDir: string): ts.ParsedCommandLine | undefined {
  const configPath = ['tsconfig.build.json', 'tsconfig.json']
    .map(name => path.join(packageDir, name))
    .find(candidate => fs.existsSync(candidate))

  if (!configPath) {
    return undefined
  }

  return ts.getParsedCommandLineOfConfigFile(configPath, undefined, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: () => {},
  })
}

function getExportedTypesPaths(packageDir: string): string[] {
  const packageJson = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf-8'))
  const exportEntries: unknown[] = Object.values(packageJson.exports ?? {})

  return exportEntries.flatMap(entry =>
    entry && typeof entry === 'object' && 'types' in entry && typeof entry.types === 'string' ? [entry.types] : [],
  )
}

function findPackageDir(startDir: string): string | undefined {
  let dir = startDir
  while (!fs.existsSync(path.join(dir, 'package.json'))) {
    const parent = path.dirname(dir)
    if (parent === dir) {
      return undefined
    }
    dir = parent
  }
  return dir
}
