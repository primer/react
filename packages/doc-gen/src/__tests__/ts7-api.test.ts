import {describe, expect, it} from 'vitest'
import path from 'node:path'
import {API} from 'typescript-next/sync'

const fixtureDirectory = path.resolve(import.meta.dirname, 'fixtures/public-api')

describe('TypeScript 7 sync API exploration', () => {
  it('can inspect a component props type from a configured project', () => {
    const configFile = path.join(fixtureDirectory, 'tsconfig.json')
    const componentFile = path.join(fixtureDirectory, 'src/PublicComponent/PublicComponent.tsx')
    const api = new API({cwd: fixtureDirectory})
    let snapshot: ReturnType<typeof api.createSnapshot> | undefined

    try {
      snapshot = api.createSnapshot({openProjects: [configFile]})
      const project = snapshot.getConfiguredProject(configFile)

      if (!project) {
        throw new Error(`Could not load project from ${configFile}`)
      }

      const sourceSymbol = project.checker.getSymbolOfSourceFile(componentFile)

      if (!sourceSymbol) {
        throw new Error(`Could not load module symbol from ${componentFile}`)
      }

      const exports = project.checker.getExportsOfModule(sourceSymbol)
      const propsSymbol = exports.find(symbol => symbol.name === 'PublicComponentProps')

      if (!propsSymbol) {
        throw new Error('PublicComponentProps export was not found')
      }

      const propsType = project.checker.getDeclaredTypeOfSymbol(propsSymbol)
      const propertyNames = propsType.getProperties().map(property => property.name)

      expect(propertyNames).toContain('size')
      expect(propertyNames).toContain('onPick')
    } finally {
      snapshot?.dispose()
      api.close()
    }
  })
})
