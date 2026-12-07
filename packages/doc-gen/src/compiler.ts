import fs from 'node:fs'
import path from 'node:path'
import {API, type Project, type Snapshot} from 'typescript/sync'

const NON_SOURCE_FILE = /\.(?:test|spec|stories)\.[cm]?[jt]sx?$/
const sharedPrograms = new Map<string, DocgenProgram>()

export interface DocgenProgram {
  api: API
  snapshot: Snapshot
  project: Project
  rootFileNames: readonly string[]
  dispose(): void
}

function findTSConfig(rootDir?: string): string {
  const start = rootDir ? path.resolve(rootDir) : process.cwd()
  let directory = start
  for (;;) {
    const config = path.join(directory, 'tsconfig.json')
    if (fs.existsSync(config)) {
      return config
    }
    const parent = path.dirname(directory)
    if (parent === directory) {
      return path.join(start, 'tsconfig.json')
    }
    directory = parent
  }
}

function createTSProgram(configPath: string, includeRoot: (fileName: string) => boolean): DocgenProgram {
  const api = new API()
  try {
    const config = api.parseConfigFile(configPath)
    if (config.errors.length > 0) {
      throw new Error(`Could not parse TypeScript configuration ${configPath}: ${JSON.stringify(config.errors)}`)
    }
    const rootFileNames = config.fileNames.filter(includeRoot)
    const snapshot = api.createSnapshot({
      createPrograms: [{rootFiles: rootFileNames, compilerOptions: config.options}],
    })
    const project = snapshot.getProjects().find(item => item.id === snapshot.operation.createdPrograms[0].id)
    if (!project) {
      snapshot.dispose()
      throw new Error(`Could not create TypeScript project for ${configPath}`)
    }
    let disposed = false
    return {
      api,
      snapshot,
      project,
      rootFileNames,
      dispose() {
        if (disposed) {
          return
        }
        disposed = true
        if (sharedPrograms.get(configPath) === this) {
          sharedPrograms.delete(configPath)
        }
        try {
          snapshot.dispose()
        } finally {
          api.close()
        }
      },
    }
  } catch (error) {
    api.close()
    throw error
  }
}

export function getTSProgram(rootDir?: string): DocgenProgram {
  return createTSProgram(findTSConfig(rootDir), () => true)
}

export function getSharedTSProgram(rootDir?: string): DocgenProgram {
  const configPath = findTSConfig(rootDir)
  let program = sharedPrograms.get(configPath)
  if (!program) {
    program = createTSProgram(configPath, fileName => !NON_SOURCE_FILE.test(fileName))
    sharedPrograms.set(configPath, program)
  }
  return program
}

export function disposeSharedTSPrograms(): void {
  for (const program of sharedPrograms.values()) {
    program.dispose()
  }
  sharedPrograms.clear()
}
