import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {Worker} from 'node:worker_threads'
import glob from 'fast-glob'

const VIRTUAL_MODULE_ID = 'virtual:primer-docs-json'
const RESOLVED_ID = `\0${VIRTUAL_MODULE_ID}`

/** @returns {import('vite').Plugin} */
export function stubPrimerDocsJson() {
  return {
    name: 'stub-primer-docs-json',
    resolveId: id => (id === VIRTUAL_MODULE_ID ? RESOLVED_ID : null),
    load: id => (id === RESOLVED_ID ? 'export default []' : null),
  }
}

/**
 * @typedef {{name: string, props: Array<Record<string, unknown>>, subcomponents?: DocsEntry[]}} DocsEntry
 * @typedef {Record<string, {hash: string, docs: DocsEntry}>} Cache
 * @typedef {{file: string, docs?: DocsEntry, error?: string}} WorkerResult
 */

/**
 * Serves every `*.docs.json` file to the Storybook preview as `virtual:primer-docs-json`.
 *
 * Props marked `derive` need the TypeScript checker, which takes a few seconds, so it runs in a worker thread.
 * `storybook build` waits for it. The dev server serves the last derived result from disk and refreshes the cache in
 * the background, so fresh results show up on the next page load. It only waits when there is no cache yet.
 *
 * @param {{root: string}} options
 * @returns {import('vite').Plugin}
 */
export function primerDocsJson({root}) {
  const cacheFile = path.join(root, 'node_modules', '.cache', 'primer-storybook', 'docs-json.json')
  /** @type {'build' | 'serve'} */
  let command = 'serve'
  /** @type {import('vite').ViteDevServer | undefined} */
  let server
  let cache = readCache(cacheFile)
  let refreshStarted = false
  /** @type {Worker | undefined} */
  let activeWorker
  /** @type {Promise<void> | undefined} */
  let running
  /** @type {Set<string>} */
  const queued = new Set()

  /** @param {string} file */
  const key = file => path.relative(root, file)
  const findDocsFiles = () => glob.sync('src/**/*.docs.json', {cwd: root, absolute: true}).sort()
  const sourceRoot = path.join(root, 'src')

  /**
   * @param {'info' | 'warn'} level
   * @param {string} message
   */
  function log(level, message) {
    const logger = server?.config.logger
    if (logger) logger[level](`[primer-docs-json] ${message}`, {timestamp: true})
    // eslint-disable-next-line no-console
    else console[level](`[primer-docs-json] ${message}`)
  }

  async function deriveQueued() {
    while (queued.size > 0) {
      const files = [...queued].filter(file => fs.existsSync(file))
      queued.clear()
      if (files.length === 0) continue
      const hashes = new Map(files.map(file => [file, hashFile(file)]))
      const results = await runWorker(files)
      if (!results) return

      const failures = results.filter(result => result.error)
      for (const result of results) {
        if (result.docs)
          cache[key(result.file)] = {hash: /** @type {string} */ (hashes.get(result.file)), docs: result.docs}
      }
      writeCache(cacheFile, cache)
      if (failures.length > 0) log('warn', `Unable to derive props for ${failures.map(f => key(f.file)).join(', ')}`)
    }
  }

  async function deriveSafely() {
    try {
      await deriveQueued()
    } catch (error) {
      log('warn', `Deriving props failed: ${error instanceof Error ? error.message : error}`)
    } finally {
      running = undefined
      invalidate()
    }
  }

  /** @param {string[]} files */
  function derive(files) {
    for (const file of files) queued.add(file)
    running ??= deriveSafely()
    return running
  }

  /**
   * @param {string[]} files
   * @returns {Promise<WorkerResult[] | undefined>}
   */
  function runWorker(files) {
    return new Promise(resolve => {
      const worker = new Worker(new URL('./derive-worker.mjs', import.meta.url), {
        workerData: {files},
        execArgv: ['--no-deprecation'],
      })
      activeWorker = worker
      /** @param {WorkerResult[]} [results] */
      const done = results => {
        if (activeWorker === worker) activeWorker = undefined
        resolve(results)
      }
      worker.once('message', (/** @type {{results?: WorkerResult[], error?: string}} */ message) => {
        if (message.error) {
          log('warn', `Falling back to authored docs.json without derived props: ${message.error}`)
        }
        done(message.results)
      })
      worker.once('error', error => {
        log('warn', `Deriving props failed: ${error.message}`)
        done()
      })
      worker.once('exit', () => done())
    })
  }

  // Drop the module from the dev server's cache without sending an HMR update, so open pages aren't reloaded
  function invalidate() {
    const moduleGraph = server?.environments.client.moduleGraph
    const mod = moduleGraph?.getModuleById(RESOLVED_ID)
    if (mod) moduleGraph?.invalidateModule(mod)
  }

  return {
    name: 'primer-docs-json',
    configResolved(config) {
      command = config.command
    },
    configureServer(devServer) {
      server = devServer
      devServer.watcher.add(sourceRoot)
      devServer.watcher.on('all', (event, file) => {
        if (!refreshStarted || !['add', 'change', 'unlink'].includes(event)) return
        if (!file.startsWith(`${sourceRoot}${path.sep}`) || !/\.tsx?$/.test(file)) return
        if (/\.(stories|test|figma)\.tsx?$/.test(file)) return
        // A prop type can be imported from another component, so refresh the batch in the background.
        void derive(findDocsFiles())
      })
    },
    resolveId: {
      filter: {id: new RegExp(`^${VIRTUAL_MODULE_ID}$`)},
      handler: () => RESOLVED_ID,
    },
    load: {
      filter: {id: new RegExp(`^\0${VIRTUAL_MODULE_ID}$`)},
      async handler() {
        const files = findDocsFiles()
        if (command === 'build') {
          cache = {}
          await derive(files)
        } else if (!refreshStarted) {
          refreshStarted = true
          const refresh = derive(files)
          // Without a cache, wait once so the first page load has complete controls
          if (Object.keys(cache).length === 0) await refresh
        }

        const docs = files.map(file => {
          this.addWatchFile(file)
          const contents = fs.readFileSync(file, 'utf-8')
          const cached = cache[key(file)]
          if (cached?.hash === hash(contents)) return cached.docs
          return withStaleDerivedProps(JSON.parse(contents), cached?.docs)
        })

        return `export default ${JSON.stringify(docs)}`
      },
    },
    watchChange(id, {event}) {
      if (id.endsWith('.docs.json') && event !== 'delete') void derive([id])
    },
    closeBundle() {
      void activeWorker?.terminate()
    },
  }
}

/**
 * Uses the authored docs.json, filling props marked `derive` from the previous derived result until a fresh one is ready
 *
 * @param {DocsEntry} authored
 * @param {DocsEntry} [previous]
 * @returns {DocsEntry}
 */
function withStaleDerivedProps(authored, previous) {
  return {
    ...authored,
    props: authored.props.map(({derive, ...prop}) => {
      const previousProp = derive ? previous?.props.find(p => p.name === prop.name) : undefined
      return {...previousProp, ...prop}
    }),
    subcomponents: authored.subcomponents?.map(sub =>
      withStaleDerivedProps(
        sub,
        previous?.subcomponents?.find(p => p.name === sub.name),
      ),
    ),
  }
}

/** @param {string} contents */
function hash(contents) {
  return crypto.createHash('sha1').update(contents).digest('hex')
}

/** @param {string} file */
function hashFile(file) {
  return hash(fs.readFileSync(file, 'utf-8'))
}

/**
 * @param {string} cacheFile
 * @returns {Cache}
 */
function readCache(cacheFile) {
  try {
    return JSON.parse(fs.readFileSync(cacheFile, 'utf-8'))
  } catch {
    return {}
  }
}

/**
 * @param {string} cacheFile
 * @param {Cache} cache
 */
function writeCache(cacheFile, cache) {
  try {
    fs.mkdirSync(path.dirname(cacheFile), {recursive: true})
    fs.writeFileSync(cacheFile, JSON.stringify(cache))
  } catch {
    // The cache only speeds up the next dev server start
  }
}
