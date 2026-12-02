import fs from 'node:fs'

export interface E2ESelection {
  files: string[]
  stories: string[]
  reason: string
}

export function readSelection(): E2ESelection | undefined {
  const filename = process.env.E2E_SELECTION
  if (!filename) return

  const value: unknown = JSON.parse(fs.readFileSync(filename, 'utf8'))
  if (typeof value === 'object' && value !== null && 'fullSuite' in value && value.fullSuite === true) return
  if (
    typeof value !== 'object' ||
    value === null ||
    !('files' in value) ||
    !Array.isArray(value.files) ||
    !value.files.every(file => typeof file === 'string') ||
    !('stories' in value) ||
    !Array.isArray(value.stories) ||
    !value.stories.every(story => typeof story === 'string') ||
    !('reason' in value) ||
    typeof value.reason !== 'string'
  ) {
    throw new Error(`Invalid E2E selection: ${filename}`)
  }
  return {files: value.files, stories: value.stories, reason: value.reason}
}
