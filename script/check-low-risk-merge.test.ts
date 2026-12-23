import {spawnSync} from 'node:child_process'
import {expect, test} from 'vitest'

interface ChangedFile {
  filename: string
  previous_filename?: string
}

function checkWaiver(
  files: ChangedFile[],
  {headRef = 'feature', changedFiles = files.length, currentSha = 'head'} = {},
) {
  const pr = {
    number: 123,
    // eslint-disable-next-line camelcase -- Match the REST API field name.
    changed_files: changedFiles,
    head: {ref: headRef, sha: 'head'},
    base: {ref: 'main', sha: 'base'},
  }

  return spawnSync(
    'bash',
    [
      '-c',
      `
        gh() {
          case "$*" in
            *'/files?per_page=100'*) printf '%s\\n' "$PR_FILES" ;;
            'api repos/primer/react/pulls/123') printf '%s\\n' "$CURRENT_PR" ;;
            *) printf 'Unexpected gh arguments: %s\\n' "$*" >&2; return 1 ;;
          esac
        }
        export -f gh
        bash script/check-low-risk-merge.sh
      `,
    ],
    {
      input: JSON.stringify(pr),
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_REPOSITORY: 'primer/react',
        PR_FILES: files.map(file => JSON.stringify(file)).join('\n'),
        CURRENT_PR: JSON.stringify({...pr, head: {...pr.head, sha: currentSha}}),
      },
    },
  )
}

test('requires review for the release pull request even when its files are eligible', () => {
  const result = checkWaiver([{filename: 'packages/react/CHANGELOG.md'}], {
    headRef: 'changeset-release/main',
  })

  expect(result.status).toBe(0)
  expect(result.stdout).toContain('The release pull request is not eligible')
})

test.each([
  '.github/actions/build/action.yml',
  'packages/react/package.json',
  'package-lock.json',
  'script/build-docs',
  'packages/react/script/build',
  'packages/react/rolldown.config.ts',
  '.changeset/config.json',
  '.changeset/pre.json',
])('requires review for changes to %s', filename => {
  const result = checkWaiver([{filename: 'README.md'}, {filename}])

  expect(result.status).toBe(0)
  expect(result.stdout).toContain('The pull request changes build, dependency, release, or GitHub configuration files.')
})

test('requires review when a rename removes a protected path', () => {
  const result = checkWaiver([
    // eslint-disable-next-line camelcase -- Match the REST API field name.
    {filename: 'docs/old-build.yml', previous_filename: '.github/workflows/build.yml'},
  ])

  expect(result.status).toBe(0)
  expect(result.stdout).toContain('The pull request changes build, dependency, release, or GitHub configuration files.')
})

test('does not block ordinary source and docs changes', () => {
  const result = checkWaiver([
    {filename: 'packages/react/src/Button/Button.tsx'},
    {filename: 'contributor-docs/adrs/adr-027-low-risk-merge.md'},
  ])

  expect(result.status).toBe(0)
  expect(result.stdout).toBe('')
})

test('does not grant a waiver when some changed files are missing', () => {
  const result = checkWaiver([{filename: 'README.md'}], {changedFiles: 2})

  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Could not read the complete changed-file list')
})

test('does not grant a waiver when the PR revision changes during the file read', () => {
  const result = checkWaiver([{filename: 'README.md'}], {currentSha: 'new-head'})

  expect(result.status).toBe(1)
  expect(result.stderr).toContain('changed while reading its files')
})
