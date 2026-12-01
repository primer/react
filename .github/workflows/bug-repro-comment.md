---
description: |
  Build a CodeSandbox reproduction for bug issues from examples/codesandbox and
  post (or update) a single comment on the issue with the link. Proposes a pull
  request against this workflow when a run shows a clear speed or cost win.
intent: Give maintainers a one-click, minimal reproduction of each reported Primer React bug so triage starts from running code instead of prose.
strict: true

on:
  issues:
    types: [opened, typed]
  workflow_dispatch:
    inputs:
      issue_number:
        description: Issue number to build a reproduction for
        required: true
        type: number
      post_comment:
        description: Post or update the reproduction comment on the issue
        required: false
        type: boolean
        default: true
  roles: all

if: github.event_name == 'workflow_dispatch' || github.event.issue.type.name == 'Bug'

concurrency:
  job-discriminator: ${{ inputs.issue_number || github.event.issue.number || github.run_id }}

permissions:
  contents: read
  issues: read
  pull-requests: read
  copilot-requests: write

network:
  allowed:
    - defaults
    - node

tools:
  github:
    mode: gh-proxy
    toolsets: [issues, pull_requests]

steps:
  - name: Set up Node.js
    uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1
    with:
      node-version-file: .nvmrc
  - name: Prepare CodeSandbox tooling
    run: |
      set -euo pipefail
      tool=/tmp/gh-aw/csb-tool
      mkdir -p "$tool"
      npm install --prefix "$tool" --no-save --no-audit --no-fund lz-string@1.5.0 > /dev/null
      cat > "$tool/define-url.mjs" <<'EOF'
      import {readFileSync, readdirSync} from 'node:fs'
      import {join, relative} from 'node:path'
      import {createRequire} from 'node:module'

      const LZString = createRequire(import.meta.url)('lz-string')
      const root = process.argv[2]
      // CodeSandbox returns 414 for define URLs above ~9000 characters
      const limit = 8000
      const ignored = new Set(['node_modules', 'dist', 'package-lock.json'])

      function walk(dir, files) {
        for (const entry of readdirSync(dir, {withFileTypes: true})) {
          if (ignored.has(entry.name)) {
            continue
          }
          const path = join(dir, entry.name)
          if (entry.isDirectory()) {
            walk(path, files)
            continue
          }
          const name = relative(root, path)
          const content = readFileSync(path, 'utf8')
          files[name] = {
            content: name === 'package.json' ? JSON.parse(content) : content,
            isBinary: false,
          }
        }
        return files
      }

      const files = walk(root, {})
      const parameters = LZString.compressToBase64(JSON.stringify({files}))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      const url = `https://codesandbox.io/api/v1/sandboxes/define?parameters=${parameters}&query=${encodeURIComponent('file=/src/App.tsx')}`
      console.log(url)
      console.error(`length=${url.length} limit=${limit} files=${Object.keys(files).join(',')}`)
      if (url.length > limit) {
        console.error('URL exceeds the limit. Remove files or shorten the reproduction.')
        process.exit(1)
      }
      EOF
  - name: Stage the CodeSandbox example
    run: |
      set -euo pipefail
      dest=/tmp/gh-aw/repro
      mkdir -p "$dest"
      cp -R examples/codesandbox/. "$dest"
      # Keep the define URL short: drop files the sandbox does not need
      rm -rf "$dest/dist" "$dest/node_modules" "$dest/README.md" "$dest/.gitignore" "$dest/tsconfig.node.json"
      cat > "$dest/.codesandbox/tasks.json" <<'EOF'
      {"setupTasks":[{"name":"Install","command":"npm install"}],"tasks":{"dev":{"name":"dev","command":"npm run dev -- --port 3000","runAtStart":true,"preview":{"port":3000}}}}
      EOF
      cat > "$dest/tsconfig.json" <<'EOF'
      {"compilerOptions":{"target":"ES2020","lib":["ES2020","DOM","DOM.Iterable"],"module":"ESNext","moduleResolution":"bundler","allowImportingTsExtensions":true,"isolatedModules":true,"noEmit":true,"jsx":"react-jsx","skipLibCheck":true,"strict":true},"include":["src"]}
      EOF
      cat > "$dest/index.html" <<'EOF'
      <!doctype html>
      <html lang="en">
        <body>
          <div id="root"></div>
          <script type="module" src="/src/main.tsx"></script>
        </body>
      </html>
      EOF

safe-outputs:
  allowed-domains:
    - codesandbox.io
  add-comment:
    max: 1
    target: ${{ github.event.issue.number || inputs.issue_number }}
    replace-older-comments: true
    pull-requests: false
    staged: ${{ github.event_name == 'workflow_dispatch' && !inputs.post_comment }}
  create-pull-request:
    title-prefix: '[bug-repro-comment] '
    labels: [skip changeset]
    draft: true
    max: 1
    auto-close-issue: false
    allowed-files:
      - .github/aw/bug-repro-comment.md

timeout-minutes: 15
---

{{#runtime-import .github/aw/bug-repro-comment.md}}
