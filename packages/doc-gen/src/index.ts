import fs from 'fs'
import path from 'path'
import type {AuthoredDocsFile, AuthoredDocsPropInfo, DocsFile, DocsPropInfo} from './types'
import {
  getSharedTSProgram,
  parseTypeInfo,
  updateJSDocsForProp,
  type TSParsedComponentInfo,
  type TSPropInfo,
} from './ts-utils'
import yargs from 'yargs'
import {hideBin} from 'yargs/helpers'

export {getTSProgram, parseTypeInfo} from './ts-utils'
export {lintDocs, getDocsDiagnosticKey, parseDocsBaseline, compareDocsBaseline} from './lint'

export interface PropCompareError {
  name: string
  missingInTS?: boolean
  missingInDocs?: boolean
  missingJSDoc?: boolean
  mismatchedType?: boolean
  mismatchedDefaultValue?: boolean
  mismatchedRequired?: boolean
}

export function createComparisonSummary(
  docsProps: AuthoredDocsPropInfo[],
  parsedTSInfo: TSParsedComponentInfo,
): Record<string, PropCompareError> {
  const propResults: Record<string, PropCompareError> = {}

  const allProps = new Set<string>([...docsProps.map(p => p.name), ...Object.keys(parsedTSInfo.props)])

  for (const propName of allProps.keys()) {
    const docProp = docsProps.find(p => p.name === propName)
    const tsProp: TSPropInfo | undefined = parsedTSInfo.props[propName]

    const propSummary: PropCompareError = {
      name: propName,
      missingInTS: tsProp ? false : true,
      missingInDocs: docProp ? false : true,
      mismatchedType:
        (docProp?.type === undefined && tsProp?.type === undefined) ||
        (docProp?.type && tsProp?.type && docProp.type !== tsProp.type)
          ? true
          : false,
      mismatchedRequired: (docProp?.required && !tsProp?.required) || (tsProp?.required && !docProp?.required),
      mismatchedDefaultValue:
        docProp?.defaultValue !== undefined &&
        docProp.defaultValue !== '' &&
        docProp.defaultValue !== tsProp?.defaultValue,
      missingJSDoc: docProp?.description && !tsProp?.description ? true : false,
    }

    propResults[propName] = propSummary
  }

  return propResults
}

function logVerboseComparison(
  comparison: Record<string, PropCompareError>,
  docs: DocsFile,
  parsedTSInfo: TSParsedComponentInfo,
) {
  for (const [propName, summary] of Object.entries(comparison)) {
    const tsProp = parsedTSInfo.props[propName]
    const docProp = docs.props.find(p => p.name === propName)

    // eslint-disable-next-line no-console
    console.log(`Prop: ${propName}`)
    // eslint-disable-next-line no-console
    console.table([
      {
        Rule: 'Type',
        Match: summary.mismatchedType ? '❌' : '✅',
        TS: tsProp?.type,
        Docs: docProp?.type,
      },
      {
        Rule: 'Required',
        Match: summary.mismatchedRequired ? '❌' : '✅',
        TS: tsProp?.required,
        Docs: docProp?.required,
      },
      {
        Rule: 'Default Value',
        Match: summary.mismatchedDefaultValue ? '❌' : '✅',
        TS: tsProp?.defaultValue,
        Docs: docProp?.defaultValue,
      },
      {
        Rule: 'Description',
        Match: summary.missingJSDoc ? '❌' : '✅',
        TS: tsProp?.description,
        Docs: docProp?.description,
      },
    ])
  }
}

function logPropComparison(results: Record<string, PropCompareError>) {
  // eslint-disable-next-line no-console
  console.table(
    Object.entries(results).map(([propName, error]) => ({
      Prop: propName,
      ['Missing in TS']: error.missingInTS ? '❌' : undefined,
      ['Missing in Docs']: error.missingInDocs ? '❌' : undefined,
      ['Mismatched Types']: error.mismatchedType ? '❌' : undefined,
      ['Mismatched Required']: error.mismatchedRequired ? '❌' : undefined,
      ['Mismatched Default Value']: error.mismatchedDefaultValue ? '❌' : undefined,
      ['Mismatched JSDoc']: error.missingJSDoc ? '❌' : undefined,
    })),
  )
}

function mergeDerivedProps(
  props: AuthoredDocsPropInfo[],
  tsProps: TSParsedComponentInfo['props'] | undefined,
): DocsPropInfo[] {
  return props.map(({derive, ...rest}) => {
    const tsInfo = tsProps?.[rest.name]

    if (derive && tsInfo) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const {source, propSymbol, ...restTSInfo} = tsInfo

      return {
        ...restTSInfo,
        ...rest,
      }
    }

    return rest
  })
}

/**
 * Derive one component's props, and its `passthrough` when the docs don't author one
 */
function deriveComponentDocs(
  authoredDocs: AuthoredDocsFile,
  tsInfo: Pick<TSParsedComponentInfo, 'props' | 'passthrough' | 'excludedProps'> | undefined,
  inferPassthrough: boolean,
): DocsFile {
  const passthrough = authoredDocs.passthrough ?? (inferPassthrough ? tsInfo?.passthrough : undefined)

  return {
    ...authoredDocs,
    props: mergeDerivedProps(
      authoredDocs.props.filter(prop => !tsInfo?.excludedProps?.includes(prop.name)),
      tsInfo?.props,
    ),
    ...(passthrough && {passthrough}),
  }
}

function getSubcomponentNames(authoredDocs: AuthoredDocsFile): string[] {
  return (authoredDocs.subcomponents ?? []).map(sub => sub.name)
}

/**
 * Merge TypeScript-derived prop info into the authored docs for every prop marked `derive`
 */
export function deriveDocs(
  authoredDocs: AuthoredDocsFile,
  parsedTSInfo: TSParsedComponentInfo,
  inferPassthrough = true,
): DocsFile {
  const tsSubComponents = Object.values(parsedTSInfo.subComponents ?? {})
  const docs: DocsFile = deriveComponentDocs(authoredDocs, parsedTSInfo, inferPassthrough)

  if (authoredDocs.subcomponents) {
    docs.subcomponents = authoredDocs.subcomponents.map(sub =>
      deriveComponentDocs(
        sub,
        tsSubComponents.find(tsSub => tsSub.componentName === sub.name),
        inferPassthrough,
      ),
    )
  }

  return docs
}

export function processDocsFile(docsFilePath: string): DocsFile {
  const fileContent = fs.readFileSync(docsFilePath, 'utf-8')
  const authoredDocs: AuthoredDocsFile = JSON.parse(fileContent)
  const printAllSummary = process.env.SHOW_ALL === '1'

  const hasDerivedProps =
    authoredDocs.props.some(p => p.derive) ||
    (authoredDocs.subcomponents ?? []).some(sub => sub.props.some(p => p.derive))
  const parsedTSInfo = parseTypeInfo(
    path.dirname(docsFilePath),
    authoredDocs.name,
    undefined,
    getSubcomponentNames(authoredDocs),
  )
  // Privacy tags also apply to handwritten docs; keep passthrough inference opt-in through derivation.
  const docs = deriveDocs(authoredDocs, parsedTSInfo, hasDerivedProps || printAllSummary)

  if (printAllSummary) {
    const summary = createComparisonSummary(docs.props, parsedTSInfo)
    logPropComparison(summary)
  }

  return docs
}

/**
 * Update the .docs.json file for the component to pull props from TypeScript
 * Since we're only writing back the JSDoc & default values, we're only going to remove those if there are conflicts
 * Remove the others if they're the same
 */
async function updateDocsFileForProp(docsFilePath: string, propSummary: PropCompareError): Promise<void> {
  const currentDocsFile = await fs.promises.readFile(docsFilePath, 'utf-8')
  const authoredDocs: AuthoredDocsFile = JSON.parse(currentDocsFile)

  authoredDocs.props = authoredDocs.props.map(p => {
    const overrides: Partial<AuthoredDocsPropInfo> = {
      description: undefined,
      defaultValue: undefined,
    }

    if (!propSummary.mismatchedRequired) {
      overrides.required = undefined
    }

    if (!propSummary.mismatchedType) {
      overrides.type = undefined
    }

    // Split these up so we retain the original prop order, unless we're removing something
    return {
      ...p,
      ...overrides,
    }
  })

  await fs.promises.writeFile(docsFilePath, `${JSON.stringify(authoredDocs, null, 2)}\n`, 'utf-8')
}

export function compareTSDocsForComponent(componentPath: string) {
  let componentDocsFile = componentPath

  if (fs.statSync(componentPath).isDirectory()) {
    const foundDocsFile = fs.readdirSync(componentPath).find(f => f.endsWith('docs.json'))
    if (foundDocsFile) {
      componentDocsFile = path.join(componentPath, foundDocsFile)
    }
  }

  const fileContent = fs.readFileSync(componentDocsFile, 'utf-8')
  const authoredDocs: AuthoredDocsFile = JSON.parse(fileContent)
  const componentEntry = path.dirname(componentDocsFile)
  const program = getSharedTSProgram(componentEntry)

  const parsedTSInfo = parseTypeInfo(componentEntry, authoredDocs.name, program, getSubcomponentNames(authoredDocs))
  // Compare against the derived docs so `derive`d props reflect what will actually be published
  const docs = deriveDocs(authoredDocs, parsedTSInfo)

  const results = createComparisonSummary(docs.props, parsedTSInfo)

  return {
    propCompareResults: results,
    parsedTSInfo,
    docs,
    componentDocsFile,
    componentDir: componentEntry,
    subComponents: docs.subcomponents
      ?.map(subCompInfo => {
        const parsedTS = Object.values(parsedTSInfo.subComponents ?? {}).find(
          tsComp => tsComp.componentName === subCompInfo.name,
        )

        if (parsedTS) {
          return {
            componentName: subCompInfo.name,
            parsedTSInfo: parsedTS,
            docs: subCompInfo,
            propCompareResults: createComparisonSummary(subCompInfo.props, parsedTS),
          }
        }
      })
      .filter(Boolean),
  }
}

export async function main() {
  const argv = await yargs(hideBin(process.argv))
    .command('validate [path]', 'Validate the docs.json and TS prop-types for your Component match')
    .positional('path', {
      describe: 'Path to the component directory or docs.json file',
      type: 'string',
    })
    .option('verbose', {
      alias: 'v',
      type: 'boolean',
    })
    .help('h')
    .strictCommands()
    .alias('h', 'help')
    .parse()

  const {verbose, fix, path: componentPath} = argv

  if (!componentPath || typeof componentPath !== 'string') {
    // eslint-disable-next-line no-console
    console.error('Error: Component path is required.')
    process.exit(1)
  }

  const {propCompareResults, parsedTSInfo, docs, componentDocsFile, componentDir, subComponents} =
    compareTSDocsForComponent(componentPath)

  // eslint-disable-next-line no-console
  console.log(`${docs.name}`)
  logPropComparison(propCompareResults)

  for (const subCompInfo of subComponents ?? []) {
    if (!subCompInfo) {
      continue
    }

    // eslint-disable-next-line no-console
    console.log(`\n${subCompInfo.componentName}`)
    logPropComparison(subCompInfo.propCompareResults)
  }

  if (verbose) {
    logVerboseComparison(propCompareResults, docs, parsedTSInfo)
  }

  if (fix) {
    // eslint-disable-next-line no-console
    console.log(`Fixing descriptions for ${docs.name}`)

    // Sort props by file & location so we can write updates from the bottom up
    // This preserves their original location in the file prior to being overridden
    const groupedPropsBySourceFile = Object.entries(propCompareResults).reduce<
      Record<string, Array<{name: string; location: number}>>
    >((acc, [propName]) => {
      const tsProp = parsedTSInfo.props[propName]
      const sourceFile = tsProp?.source?.fileName

      if (sourceFile) {
        acc[sourceFile] = [
          ...(acc[sourceFile] ?? []),
          {
            name: propName,
            location: tsProp.propSymbol.valueDeclaration?.getStart() ?? 0,
          },
        ]
      }

      return acc
    }, {})

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    for (const [_sourceFile, props] of Object.entries(groupedPropsBySourceFile)) {
      for (const {name: propName} of props.sort((a, b) => b.location - a.location)) {
        const tsProp = parsedTSInfo.props[propName]
        const docProp = docs.props.find(p => p.name === propName)
        const summary = propCompareResults[propName]

        if (tsProp && docProp) {
          if (summary.missingJSDoc || summary.mismatchedDefaultValue) {
            await updateJSDocsForProp(tsProp, docProp, path.resolve(componentDir))
          }

          if (!summary.missingInTS) {
            await updateDocsFileForProp(componentDocsFile, summary)
          }
        }

        // eslint-disable-next-line no-console
        console.log(`Updated JSDoc for ${propName}`)
      }
    }
  }
}
