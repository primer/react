#!/usr/bin/env node

import {disposeSharedTSPrograms, main} from '../dist/index.js'

try {
  await main()
} catch {
  process.exitCode = 1
} finally {
  disposeSharedTSPrograms()
}
