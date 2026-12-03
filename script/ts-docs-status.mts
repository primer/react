import fs from 'node:fs'
import path from 'node:path'
import glob from 'fast-glob'
import {compareTSDocsForComponent, type PropCompareError} from '@primer/doc-gen'

const rootDir = path.resolve(import.meta.dirname, '..')
const componentDocsFiles = glob.sync(path.join(rootDir, 'packages/react/src/**/*.docs.json'))

type AuthoredProp = {name: string; derive?: boolean} & Record<string, unknown>
type AuthoredComponent = {name: string; props: AuthoredProp[]; subcomponents?: AuthoredComponent[]}

type ComponentStatus = {
  name: string
  passingProps: string[]
  brokenProps: string[]
  inheritedProps: string[]
  overriddenProps: string[]
}

const OVERRIDE_FIELDS = ['type', 'defaultValue', 'description', 'required']

function isBroken(propResult: PropCompareError): boolean {
  return Boolean(
    propResult.missingInDocs ||
      propResult.missingInTS ||
      propResult.mismatchedDefaultValue ||
      propResult.mismatchedRequired ||
      // Ignore for now since this is likely to cause some noise in the short-term
      // propResult.mismatchedType ||
      propResult.missingJSDoc,
  )
}

function isOverridden(authoredProp: AuthoredProp | undefined): boolean {
  return Boolean(authoredProp?.derive && OVERRIDE_FIELDS.some(field => field in authoredProp))
}

function getComponentStatus(
  name: string,
  propCompareResults: Record<string, PropCompareError>,
  authoredProps: AuthoredProp[],
  inheritedPropNames: string[] = [],
): ComponentStatus {
  const status: ComponentStatus = {name, passingProps: [], brokenProps: [], inheritedProps: [], overriddenProps: []}

  for (const [propName, propResult] of Object.entries(propCompareResults)) {
    if (!isBroken(propResult)) {
      status.passingProps.push(propName)
    } else if (propResult.missingInTS && inheritedPropNames.includes(propName)) {
      status.inheritedProps.push(propName)
    } else if (!propResult.missingInTS && isOverridden(authoredProps.find(prop => prop.name === propName))) {
      status.overriddenProps.push(propName)
    } else {
      status.brokenProps.push(propName)
    }
  }

  return status
}

const componentSummary: ComponentStatus[] = []
const unmatchedSubcomponents: string[] = []

for (const componentDocFile of componentDocsFiles) {
  const {docs, propCompareResults, parsedTSInfo, subComponents} = compareTSDocsForComponent(componentDocFile)
  const authoredDocs: AuthoredComponent = JSON.parse(fs.readFileSync(componentDocFile, 'utf-8'))

  componentSummary.push(
    getComponentStatus(docs.name, propCompareResults, authoredDocs.props, parsedTSInfo.inheritedProps),
  )

  const matchedSubcomponentNames = new Set<string>()

  for (const subCompInfo of subComponents ?? []) {
    if (!subCompInfo) {
      continue
    }

    matchedSubcomponentNames.add(subCompInfo.componentName)
    const authoredSubcomponent = authoredDocs.subcomponents?.find(sub => sub.name === subCompInfo.componentName)

    componentSummary.push(
      getComponentStatus(
        subCompInfo.componentName,
        subCompInfo.propCompareResults,
        authoredSubcomponent?.props ?? [],
        subCompInfo.parsedTSInfo.inheritedProps,
      ),
    )
  }

  for (const subcomponent of authoredDocs.subcomponents ?? []) {
    if (!matchedSubcomponentNames.has(subcomponent.name)) {
      unmatchedSubcomponents.push(subcomponent.name)
    }
  }
}

const {notBrokenPropsCount, totalPropsCount, passingCompsCount} = componentSummary.reduce(
  (acc, comp) => {
    const notBrokenCount = comp.passingProps.length + comp.inheritedProps.length + comp.overriddenProps.length
    acc.notBrokenPropsCount += notBrokenCount
    acc.totalPropsCount += notBrokenCount + comp.brokenProps.length
    if (comp.brokenProps.length === 0) {
      acc.passingCompsCount += 1
    }
    return acc
  },
  {notBrokenPropsCount: 0, totalPropsCount: 0, passingCompsCount: 0},
)

// eslint-disable-next-line no-console
console.log(`

## Component Documentation Status

**Status by component count**

![Status by component count](https://geps.dev/progress/${Math.floor((passingCompsCount / componentSummary.length) * 100)})

**Status by prop count**

![Status by prop count](https://geps.dev/progress/${Math.floor((notBrokenPropsCount / totalPropsCount) * 100)})

Inherited props are declared only by React or DOM types. Overridden props are derived props with an authored override. Neither counts as broken.

**Unmatched subcomponents (no TypeScript match):** ${unmatchedSubcomponents.length}${unmatchedSubcomponents.length > 0 ? ` (${unmatchedSubcomponents.join(', ')})` : ''}

<details>
  <summary>Detailed Component Summary</summary>

| Component Name | Passing Props (Count) | Passing Props | Broken Props (Count) | Broken Props | Inherited Props (Count) | Inherited Props | Overridden Props (Count) | Overridden Props |
|----------------|-----------------------|---------------|----------------------|--------------|-------------------------|-----------------|--------------------------|------------------|
${componentSummary
  .map(
    component =>
      `| ${[
        component.name,
        component.passingProps.length,
        component.passingProps.join(', '),
        component.brokenProps.length,
        component.brokenProps.join(', '),
        component.inheritedProps.length,
        component.inheritedProps.join(', '),
        component.overriddenProps.length,
        component.overriddenProps.join(', '),
      ].join(' | ')} |`,
  )
  .join('\n')}
</details>
`)
