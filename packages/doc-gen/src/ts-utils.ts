import ts from 'typescript'
import fs from 'node:fs'
import path from 'path'
import prettier from 'prettier'
import signale, {type DefaultMethods} from 'signale'
import type {DocsPropInfo} from './types'
import {getPassthrough, type Passthrough, type PassthroughContext} from './passthrough'
import {
  declaresTypeParameter,
  getDefaultElement,
  getPublicSymbols,
  getPublicValueNames,
  isDerivableSource,
  isThirdPartySource,
  printResolvedType,
  printTypeNode,
  type TypePrinterContext,
} from './type-printer'

type Logger = signale.Signale<DefaultMethods>

const {Signale} = signale

export interface TSPropInfo extends DocsPropInfo {
  required: boolean
  propSymbol: ts.Symbol
  source?: ts.SourceFile
}

export interface TSParsedComponentInfo {
  sourceFile: string
  componentPath: string
  componentName: string
  props: Record<string, TSPropInfo | undefined>
  /** Props declared only by dependencies outside the derivation allowlist (e.g. `@types/react`) */
  inheritedProps?: string[]
  /** Props intentionally omitted through `@internal` or `@private` JSDoc tags. */
  excludedProps?: string[]
  passthrough?: Passthrough

  subComponents?: Record<string, TSParsedComponentInfo>
}

function getFirstMatchingFile(componentPath: string, componentName: string): string | undefined {
  const paths = [
    path.join(componentPath, `index.ts`),
    path.join(componentPath, `index.tsx`),
    path.join(componentPath, `${componentName}.tsx`),
  ]

  for (const p of paths) {
    try {
      fs.accessSync(p, fs.constants.R_OK)
      return p
    } catch {
      // File does not exist or is not readable, continue to next path
    }
  }

  return undefined
}

/**
 * The tsconfig that applies to `rootDir`, or `rootDir/tsconfig.json` when there isn't one
 */
function findTSConfig(rootDir?: string): string {
  const configSearchDir = rootDir ? path.resolve(rootDir) : process.cwd()
  return ts.findConfigFile(configSearchDir, ts.sys.fileExists) ?? path.join(configSearchDir, 'tsconfig.json')
}

// Tests and stories are never documented component sources, and they import much of the rest of the project
const NON_SOURCE_FILE = /\.(?:test|spec|stories)\.[cm]?[jt]sx?$/

function createTSProgram(configPath: string, includeRoot: (fileName: string) => boolean = () => true): ts.Program {
  const config = ts.readConfigFile(configPath, ts.sys.readFile)
  const parsedConfig = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    path.dirname(configPath),
    undefined,
    configPath,
  )

  return ts.createProgram({
    rootNames: parsedConfig.fileNames.filter(includeRoot),
    options: parsedConfig.options,
  })
}

/**
 * Create a new TypeScript program for the tsconfig that applies to `rootDir`
 */
export function getTSProgram(rootDir?: string): ts.Program {
  return createTSProgram(findTSConfig(rootDir))
}

const sharedPrograms = new Map<string, ts.Program>()

/**
 * The TypeScript program for the tsconfig that applies to `rootDir`, shared by every component under that tsconfig.
 * Building a program parses every file in the project, so reusing it across components avoids repeating that
 * work (and its memory) for each one. Test and story files aren't root files, so the program only includes them when
 * another file imports them. Source changes made after the first call aren't picked up.
 */
export function getSharedTSProgram(rootDir?: string): ts.Program {
  const configPath = findTSConfig(rootDir)
  let program = sharedPrograms.get(configPath)

  if (!program) {
    program = createTSProgram(configPath, fileName => !NON_SOURCE_FILE.test(fileName))
    sharedPrograms.set(configPath, program)
  }

  return program
}

function getComponentExport(
  log: Logger,
  program: ts.Program,
  sourceFile: ts.SourceFile,
  componentName: string,
): ts.Symbol {
  const checker = program.getTypeChecker()
  const sourceSymbol = checker.getSymbolAtLocation(sourceFile)

  if (!sourceSymbol) {
    throw new Error(`No symbol found for source file ${sourceFile.fileName}`)
  }

  const exports = checker.getExportsOfModule(sourceSymbol)

  const sourceExport =
    exports.find(s => s.escapedName === componentName) ?? exports.find(s => s.escapedName === 'default')

  if (!sourceExport) {
    log.error(
      `Component ${componentName} not found in ${sourceFile.fileName}. Found exports: ${Array.from(exports.map(s => s.escapedName)).join(', ')}`,
    )
    throw new Error(`Component ${componentName} not found in ${sourceFile.fileName}`)
  }

  return sourceExport
}

/**
 * Given the symbol for a component, grab all the sub-component properties for it
 */
function getSubComponentsForSymbol(
  log: Logger,
  program: ts.Program,
  componentSymbol: ts.Symbol,
): Record<string, ts.Node> {
  const checker = program.getTypeChecker()
  const componentNode = getComponentNodeForSymbol(checker, componentSymbol)
  const componentType = checker.getTypeAtLocation(componentNode)

  if (componentType.getProperties().length === 0) {
    return {}
  }

  return componentType.getProperties().reduce(
    (acc, prop) => {
      if (prop.valueDeclaration) {
        const subCompType = checker.getTypeAtLocation(prop.valueDeclaration)

        // Use the call-signature as a Proxy for this being a React component
        // There might be a more reliable way, but this removes `defaultProps`, `displayName`, etc
        if (subCompType.getCallSignatures().length > 0) {
          acc[prop.getName()] = prop.valueDeclaration
        }
      }

      return acc
    },
    {} as Record<string, ts.Node>,
  )
}

/**
 * Print a prop's declared type (see `printTypeNode`). A prop declared several times (e.g. in each variant of a
 * union) only has a declared type when every declaration prints the same; otherwise this returns `undefined`.
 * Branches forbidding a prop yield to declarations that accept it.
 * Generic plumbing like a polymorphic `{as?: E}` yields to a concrete declaration of the same prop.
 */
function getDeclaredTypeText(context: TypePrinterContext, declarations: ts.Declaration[]): string | undefined {
  // Accessors document the readable type, which can differ from the setter's accepted input.
  const readable = declarations.filter(declaration => !ts.isSetAccessorDeclaration(declaration))
  const allowed = readable.filter(
    declaration =>
      !(
        (ts.isPropertySignature(declaration) || ts.isPropertyDeclaration(declaration)) &&
        declaration.type &&
        context.checker.getTypeFromTypeNode(declaration.type).flags & ts.TypeFlags.Never
      ),
  )
  const relevant = allowed.length > 0 ? allowed : readable
  const concrete = relevant.filter(declaration => !declaresTypeParameter(context.checker, declaration))
  const printed = new Set(
    (concrete.length > 0 ? concrete : relevant).map(declaration =>
      (ts.isPropertySignature(declaration) ||
        ts.isPropertyDeclaration(declaration) ||
        ts.isGetAccessorDeclaration(declaration)) &&
      declaration.type
        ? printTypeNode(context, declaration.type)
        : undefined,
    ),
  )

  return printed.size === 1 ? [...printed][0] : undefined
}

type JSDocInfo = Pick<TSPropInfo, 'description' | 'defaultValue'> & {deprecated: boolean}

/**
 * Read a prop's JSDoc from the first local declaration that has one. For an intersection `A & B` that is the
 * declaration in `A`, so docs from several declarations aren't joined together.
 * Without a documented local declaration, use TypeScript's docs for the prop (inherited or third-party).
 */
function getJSDocInfo(checker: ts.TypeChecker, prop: ts.Symbol, localDeclarations: ts.Declaration[]): JSDocInfo {
  const documented = localDeclarations.find(declaration => ts.getJSDocCommentsAndTags(declaration).some(ts.isJSDoc))

  if (!documented) {
    const tags = prop.getJsDocTags(checker)
    return {
      description: ts.displayPartsToString(prop.getDocumentationComment(checker)),
      defaultValue: tags
        .find(tag => tag.name === 'default')
        ?.text?.map(part => part.text)
        .join(' '),
      deprecated: tags.some(tag => tag.name === 'deprecated'),
    }
  }

  const jsDoc = ts.getJSDocCommentsAndTags(documented).filter(ts.isJSDoc).at(-1)
  const tags = ts.getJSDocTags(documented)
  const defaultTag = tags.find(tag => tag.tagName.text === 'default')

  return {
    description: ts.getTextOfJSDocComment(jsDoc?.comment)?.trim() ?? '',
    defaultValue: defaultTag ? ts.getTextOfJSDocComment(defaultTag.comment) : undefined,
    deprecated: tags.some(ts.isJSDocDeprecatedTag),
  }
}

function hasPrivacyTag(node: ts.Node): boolean {
  return ts.getJSDocTags(node).some(tag => tag.tagName.text === 'internal' || tag.tagName.text === 'private')
}

function isExcludedDeclaration(declaration: ts.Declaration): boolean {
  if (hasPrivacyTag(declaration)) {
    return true
  }

  const container = declaration.parent
  if (ts.isInterfaceDeclaration(container)) {
    return hasPrivacyTag(container)
  }
  if (!ts.isTypeLiteralNode(container)) {
    return false
  }

  let owner = container.parent
  while (ts.isParenthesizedTypeNode(owner) || ts.isUnionTypeNode(owner) || ts.isIntersectionTypeNode(owner)) {
    owner = owner.parent
  }

  return ts.isTypeAliasDeclaration(owner) && hasPrivacyTag(owner)
}

type ParsedProps = Pick<TSParsedComponentInfo, 'props' | 'inheritedProps' | 'excludedProps'>

function getPropTypesForNode(log: Logger, program: ts.Program, componentNode: ts.Node): ParsedProps {
  const props: Record<string, TSPropInfo> = {}
  let requiredProps: Set<string> | undefined
  const inheritedProps = new Set<string>()
  const excludedProps = new Set<string>()
  const checker = program.getTypeChecker()
  const typePrinterContext: TypePrinterContext = {
    checker,
    publicSymbols: getPublicSymbols(program, componentNode.getSourceFile().fileName),
  }

  const componentType = checker.getTypeAtLocation(componentNode)

  const callSignatures = componentType.getCallSignatures()

  for (const callSignature of callSignatures) {
    log.debug(`Call signature: ${checker.signatureToString(callSignature)}`)

    const params = callSignature.getParameters()

    if (params.length === 0 || params[0].valueDeclaration === undefined) {
      continue
    }

    log.debug(params[0].valueDeclaration!.getFullText())

    const propTypesType = checker.getTypeOfSymbolAtLocation(params[0], componentNode)

    const signatureProps = checker.getApparentType(propTypesType).getApparentProperties()
    const requiredInSignature = new Set(
      signatureProps.filter(prop => !(prop.flags & ts.SymbolFlags.Optional)).map(prop => prop.getName()),
    )
    if (requiredProps) {
      for (const name of requiredProps) {
        if (!requiredInSignature.has(name)) requiredProps.delete(name)
      }
    } else {
      requiredProps = requiredInSignature
    }

    for (const prop of signatureProps) {
      const declarations = prop.getDeclarations() ?? []
      if (excludedProps.has(prop.getName()) || declarations.some(isExcludedDeclaration)) {
        excludedProps.add(prop.getName())
        delete props[prop.getName()]
        continue
      }

      // Include local declarations and allowlisted dependency APIs, while keeping native attributes excluded.
      const localDeclarations = declarations.filter(d => isDerivableSource(d.getSourceFile()))

      if (declarations.length > 0 && localDeclarations.length === 0) {
        inheritedProps.add(prop.getName())
        continue
      }

      const declaredTypeText = getDeclaredTypeText(typePrinterContext, localDeclarations)
      const isRequired = !(prop.getFlags() & ts.SymbolFlags.Optional)
      const resolvedType = checker.getTypeOfSymbolAtLocation(prop, componentNode)
      let typeString = declaredTypeText ?? printResolvedType(checker, resolvedType)

      if (!isRequired && typeString.endsWith('| undefined')) {
        typeString = typeString.slice(0, -'| undefined'.length).trim()
      }

      const propSource = localDeclarations[0]?.getSourceFile()

      const {deprecated, ...jsDocInfo} = getJSDocInfo(checker, prop, localDeclarations)
      jsDocInfo.defaultValue ??=
        localDeclarations.length === 1 ? getDefaultElement(checker, localDeclarations[0], resolvedType) : undefined

      if (
        Object.prototype.hasOwnProperty.call(props, prop.getName()) &&
        (typeString === 'never' || typeString === 'undefined')
      ) {
        // Exclusive overloads must not erase a prop accepted by another signature.
        continue
      }

      props[prop.getName()] = {
        name: prop.getName(),
        type: typeString,
        propSymbol: prop,
        required: false,
        source: propSource,
        ...jsDocInfo,
        ...(deprecated && {deprecated: true}),
      }
    }
  }

  for (const name of requiredProps ?? []) {
    if (Object.prototype.hasOwnProperty.call(props, name)) props[name].required = true
  }

  return {
    props,
    inheritedProps: [...inheritedProps].filter(name => !(name in props) && !excludedProps.has(name)),
    excludedProps: [...excludedProps],
  }
}

/**
 * Given a component node (the node that is exported at the root), resolve it to the _thing_ that it actually represents.
 * i.e. Follow any redirects for exports, renaming, etc
 */
function getComponentNodeForSymbol(checker: ts.TypeChecker, componentSymbol: ts.Symbol): ts.Node {
  const declarations = componentSymbol.getDeclarations()
  if (!declarations || declarations.length === 0) {
    throw new Error(`No declarations found for component ${componentSymbol.getName()}`)
  }

  let declaration = declarations[0]

  if (ts.isExportAssignment(declaration)) {
    // If the declaration is an export assignment, we need to find the symbol it exports
    const exportedSymbol = checker.getSymbolAtLocation(declaration.getChildren()[0])
    if (!exportedSymbol) {
      throw new Error(`Unable to find export symbol for component ${componentSymbol.getName()}`)
    }
    // `import X from './X'; export default X` exports the import, so follow it to the component itself
    const exportSymbol =
      exportedSymbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exportedSymbol) : exportedSymbol
    const exportDeclarations = exportSymbol.getDeclarations()
    if (!exportDeclarations || exportDeclarations.length === 0) {
      throw new Error(`No declarations found for export symbol of component ${componentSymbol.getName()}`)
    }
    declaration = exportDeclarations[0]
  }

  if (ts.isVariableDeclaration(declaration)) {
    return declaration.initializer!
  }

  return declaration
}

function getPropTypeForComponent(log: Logger, program: ts.Program, componentSymbol: ts.Symbol): ParsedProps {
  const checker = program.getTypeChecker()

  const componentNode = getComponentNodeForSymbol(checker, componentSymbol)

  return getPropTypesForNode(log, program, componentNode)
}

function parseComponentExport(
  log: Logger,
  program: ts.Program,
  componentFile: string,
  docsBasePath: string,
  componentName: string,
  exportedComponent: ts.Symbol,
): TSParsedComponentInfo {
  const checker = program.getTypeChecker()
  const passthroughContext: PassthroughContext = {
    checker,
    publicSymbols: getPublicSymbols(program, componentFile),
    publicValueNames: getPublicValueNames(program, componentFile),
  }
  const parsedProps = getPropTypeForComponent(log, program, exportedComponent)
  const subComponents = getSubComponentsForSymbol(log, program, exportedComponent)

  log.debug(`Extracted props for ${componentName}: ${Object.keys(parsedProps.props).join(', ')}`)

  return {
    sourceFile: componentFile,
    componentPath: docsBasePath,
    componentName,
    ...parsedProps,
    passthrough: getPassthrough(
      passthroughContext,
      componentName,
      getComponentNodeForSymbol(checker, exportedComponent),
    ),
    subComponents: Object.fromEntries(
      Object.entries(subComponents).map(([name, node]) => {
        const subComponentProps = getPropTypesForNode(log, program, node)
        return [
          name,
          {
            sourceFile: componentFile,
            componentPath: docsBasePath,
            componentName: [componentName, name].join('.'),
            ...subComponentProps,
            passthrough: getPassthrough(passthroughContext, [componentName, name].join('.'), node),
          },
        ]
      }),
    ),
  }
}

function isComponentSymbol(checker: ts.TypeChecker, symbol: ts.Symbol): boolean {
  const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
  if (!(resolved.flags & ts.SymbolFlags.Value)) {
    return false
  }

  return checker.getTypeAtLocation(getComponentNodeForSymbol(checker, resolved)).getCallSignatures().length > 0
}

const IDENTIFIER_PATH = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/

/**
 * Find the exports that documented subcomponents are named after when they are not attached to the root component,
 * e.g. `Table` and `Table.Head` documented alongside `DataTable`
 */
function getSiblingExportNames(componentName: string, subcomponentNames: string[]): string[] {
  const names = subcomponentNames
    .filter(name => IDENTIFIER_PATH.test(name))
    .map(name => name.split('.')[0])
    .filter(name => name !== componentName)

  return Array.from(new Set(names))
}

/**
 * Parse the props for a component exported from the component directory's entry file.
 *
 * A standalone docs entry can name a static component property (`Component.Sub`).
 * Documented subcomponents are matched to static properties on the component (`Component.Sub`). When
 * `subcomponentNames` name another export from the same entry file (`Other` or `Other.Sub`), that export
 * and its static properties are parsed as subcomponents too.
 */
export function parseTypeInfo(
  docsBasePath: string,
  componentName: string,
  program: ts.Program = getSharedTSProgram(docsBasePath),
  subcomponentNames: string[] = [],
): TSParsedComponentInfo {
  const log = new Signale({
    scope: componentName,
    logLevel: process.env.DEBUG === '*' ? 'debug' : 'error',
  })

  log.debug(`Looking for first match in: ${docsBasePath}`)
  const separator = componentName.indexOf('.')
  const exportName = separator === -1 ? componentName : componentName.slice(0, separator)
  const componentFile = getFirstMatchingFile(docsBasePath, exportName)

  if (!componentFile) {
    throw new Error(`No source file found for component ${componentName}`)
  }

  log.debug(`Found source for ${componentName}: ${componentFile}`)

  const sourceFile = program.getSourceFile(componentFile)

  if (!sourceFile) {
    log.error(`Unable to retrieve source file for ${componentName}`)
    throw new Error(`Unable to retrieve source file for ${componentName}`)
  }

  const exportedComponent = getComponentExport(log, program, sourceFile, exportName)
  const info = parseComponentExport(log, program, componentFile, docsBasePath, exportName, exportedComponent)

  if (separator !== -1) {
    const part = Object.values(info.subComponents ?? {}).find(sub => sub.componentName === componentName)
    if (!part) {
      throw new Error(`Component ${componentName} not found in ${componentFile}`)
    }
    return part
  }

  const siblingNames = getSiblingExportNames(componentName, subcomponentNames)
  if (siblingNames.length > 0) {
    const checker = program.getTypeChecker()
    const sourceSymbol = checker.getSymbolAtLocation(sourceFile)
    const moduleExports = sourceSymbol ? checker.getExportsOfModule(sourceSymbol) : []

    for (const siblingName of siblingNames) {
      const siblingExport = moduleExports.find(s => s.escapedName === siblingName)
      if (!siblingExport || !isComponentSymbol(checker, siblingExport)) {
        continue
      }

      const {subComponents: siblingSubComponents, ...sibling} = parseComponentExport(
        log,
        program,
        componentFile,
        docsBasePath,
        siblingName,
        siblingExport,
      )

      info.subComponents = {...info.subComponents, [siblingName]: sibling}
      for (const siblingSubComponent of Object.values(siblingSubComponents ?? {})) {
        info.subComponents[siblingSubComponent.componentName] = siblingSubComponent
      }
    }
  }

  return info
}

export function generateJSDocString(tsPropInfo: TSPropInfo, docsProps: DocsPropInfo): string {
  let newJsDocText = '/**\n'
  if (docsProps.description) {
    newJsDocText += ` * ${docsProps.description}\n`
  }
  if (docsProps.defaultValue !== undefined && docsProps.defaultValue !== '') {
    if (tsPropInfo.type === 'boolean' || tsPropInfo.type === 'number') {
      newJsDocText += ` *\n * @default ${docsProps.defaultValue}\n`
    } else if (typeof docsProps.defaultValue === 'string') {
      // Unwrap the default value in case it's wrapped in quotes
      const unwrapped = docsProps.defaultValue.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1')

      newJsDocText += ` *\n * @default "${unwrapped}"\n`
    }
  }

  if (docsProps.deprecated) {
    newJsDocText += ` * @deprecated\n`
  }

  newJsDocText += ' */'

  return newJsDocText
}

export async function updateJSDocsForProp(tsPropInfo: TSPropInfo, docsProps: DocsPropInfo, componentSourceDir: string) {
  const {propSymbol} = tsPropInfo

  // Update the JSDoc comment to use the description & defaultValue from the docsProps.
  // Everything else should be the same

  const declarations = propSymbol.getDeclarations()
  if (!declarations || declarations.length === 0) {
    throw new Error(`No declarations found for prop ${propSymbol.getName()}`)
  }

  const declaration = declarations.find(d => !isThirdPartySource(d.getSourceFile())) ?? declarations[0]
  const sourceFile = declaration.getSourceFile()

  if (!sourceFile.fileName.startsWith(componentSourceDir)) {
    // eslint-disable-next-line no-console
    console.log(`Skipping prop ${propSymbol.getName()} from file ${sourceFile.fileName}`)
    // eslint-disable-next-line no-console
    console.log(`Source Dir: ${componentSourceDir}`)
    return
  }

  // read this directly since other things may have updated it
  const text = await fs.promises.readFile(sourceFile.fileName, 'utf-8')

  // Find the JSDoc comment associated with the prop
  const jsDoc = ts.getJSDocCommentsAndTags(declaration).find(ts.isJSDoc)
  const newJsDocText = generateJSDocString(tsPropInfo, docsProps)

  let updatedText: string | undefined

  if (jsDoc) {
    // If a JSDoc comment exists, replace it
    const start = jsDoc.getStart()
    const end = jsDoc.getEnd()
    updatedText = text.slice(0, start) + newJsDocText + text.slice(end)
  } else {
    // If no JSDoc comment exists, insert one before the declaration
    const start = declaration.getStart()
    updatedText = `${text.slice(0, start) + newJsDocText}\n${text.slice(start)}`
  }

  if (updatedText) {
    // Run prettier on the file

    const prettierConfig = await prettier.resolveConfig(sourceFile.fileName)
    updatedText = await prettier.format(updatedText, {...prettierConfig, filepath: sourceFile.fileName})
    fs.writeFileSync(sourceFile.fileName, updatedText, 'utf-8')
  }
}
