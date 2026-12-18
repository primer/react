import fs from 'node:fs'
import path from 'node:path'
import {buildDocs, type RawComponent, type RawHook} from './agent-docs'

const componentsInput = path.resolve('generated/components.json')
const hooksInput = path.resolve('generated/hooks.json')
const outDir = path.resolve('dist/docs')

if (!fs.existsSync(componentsInput)) {
  throw new Error(`Unable to find ${componentsInput}. Run "npm run build:components.json" first.`)
}
if (!fs.existsSync(hooksInput)) {
  throw new Error(`Unable to find ${hooksInput}. Run "npm run build:hooks.json" first.`)
}

const componentsData: {components: Record<string, RawComponent>} = JSON.parse(fs.readFileSync(componentsInput, 'utf-8'))
const hooksData: {hooks: Record<string, RawHook>} = JSON.parse(fs.readFileSync(hooksInput, 'utf-8'))
const files = buildDocs(Object.values(componentsData.components), Object.values(hooksData.hooks))

fs.rmSync(outDir, {recursive: true, force: true})

for (const [filePath, contents] of files) {
  const target = path.resolve('dist', filePath)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  fs.writeFileSync(target, contents)
}

// eslint-disable-next-line no-console
console.log(
  `Successfully built ${files.size} docs files in "dist/docs" from "generated/components.json" and "generated/hooks.json"`,
)
