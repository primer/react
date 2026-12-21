import {readFileSync, readdirSync, statSync} from 'node:fs'
import {join, relative, sep} from 'node:path'

// Files to ignore from className testing requirement
const IGNORED_FILES = [
  // Add file paths relative to project root here, e.g.:
  // 'packages/react/src/SomeComponent/SomeComponent.test.tsx',
  'packages/react/src/Portal/Portal.test.tsx',
  'packages/react/src/ActionMenu/ActionMenu.test.tsx',
  'packages/react/src/Pagination/PaginationModel.test.tsx',
  'packages/react/src/DataTable/__tests__/DataTable.test.tsx',
  'packages/react/src/DataTable/__tests__/DataTableGrouping.test.tsx',
  'packages/react/src/DataTable/__tests__/ErrorDialog.test.tsx',
  'packages/react/src/DataTable/__tests__/Pagination.test.tsx',
  'packages/react/src/FeatureFlags/__tests__/FeatureFlags.test.tsx',
  'packages/react/src/FormControl/__tests__/useFormControlForwardedProps.test.tsx',
  'packages/react/src/experimental/SelectPanel2/__tests__/SelectPanelLoading.test.tsx',
  'packages/react/src/__tests__/ThemeProvider.test.tsx',
  'packages/react/src/__tests__/next/ThemeProvider.test.tsx',
  'packages/react/src/__tests__/deprecated/ActionMenu.test.tsx',
  'packages/react/src/__tests__/Caret.test.tsx',
  // Asserts server rendering behavior, not rendered markup
  'packages/react/src/__tests__/ssr.test.tsx',
  // Asserts rendering inside a Server Component boundary, not a component's className prop
  'packages/react/src/__tests__/components.rsc.test.tsx',
  // Component API grader harness that checks prop merging across all components
  'packages/react/src/__tests__/component-api-merge.test.tsx',
  'packages/react/src/FilteredActionList/useAnnouncements.test.tsx',
  'packages/react/src/SelectPanel/useSelectPanel.test.tsx',
  'packages/react/src/TreeView/useRovingTabIndex.test.tsx',
  'packages/react/src/experimental/TextInput/textInputUtils.test.tsx',
]

function getAllTestFiles(dir: string, files: Array<string> = []) {
  const items = readdirSync(dir)

  for (const item of items) {
    const fullPath = join(dir, item)
    const stat = statSync(fullPath)

    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
      // Skip utils, hooks directories
      if (item !== 'utils' && item !== 'hooks') {
        getAllTestFiles(fullPath, files)
      }
    } else if (stat.isFile() && item.endsWith('.test.tsx') && !item.endsWith('.types.test.tsx')) {
      files.push(fullPath)
    }
  }

  return files
}

function main() {
  console.log('Checking for implementsClassName in component test files...')

  const projectRoot = join(import.meta.dirname, '..')
  const srcDir = join(projectRoot, 'packages/react/src')
  const testFiles = getAllTestFiles(srcDir)
  const missingTests: Array<string> = []

  for (const testFile of testFiles) {
    const relativePath = relative(projectRoot, testFile).split(sep).join('/')
    if (IGNORED_FILES.includes(relativePath)) {
      continue
    }

    const content = readFileSync(testFile, 'utf-8')
    const hasRelativeImport =
      content.includes("from '../") || content.includes('from "./') || content.includes("from '.")
    const hasImplementsClassName = content.includes('implementsClassName')

    if (hasRelativeImport && !hasImplementsClassName) {
      missingTests.push(relativePath)
    }
  }

  if (missingTests.length > 0) {
    console.log('❌ The following component test files are missing implementsClassName:')
    for (const file of missingTests) {
      console.log(file)
    }
    console.log('')
    console.log('Please add implementsClassName test to ensure className prop works correctly.')
    process.exit(1)
  }

  console.log('✅ All component test files include implementsClassName')
}

main()
