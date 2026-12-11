import {parentPort, workerData} from 'node:worker_threads'
import {register} from 'tsx/esm/api'

const {files} = workerData

try {
  // Load doc-gen from source so dev Storybook doesn't depend on a (possibly stale) build of it
  register()
  const {processDocsFile} = await import('../../../doc-gen/src/index.ts')
  const results = []

  for (const file of files) {
    try {
      results.push({file, docs: processDocsFile(file)})
    } catch (error) {
      results.push({file, error: String(error?.message ?? error)})
    }
  }

  parentPort.postMessage({results})
} catch (error) {
  parentPort.postMessage({error: String(error?.message ?? error)})
}
