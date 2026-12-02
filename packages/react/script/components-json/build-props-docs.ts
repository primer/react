import fs from 'node:fs'
import path from 'node:path'
import {buildPropsDocs, type RawComponent} from './props-docs'

const input = path.resolve('generated/components.json')
const outDir = path.resolve('dist/docs')

if (!fs.existsSync(input)) {
  throw new Error(`Unable to find ${input}. Run "npm run build:components.json" first.`)
}

const data: {components: Record<string, RawComponent>} = JSON.parse(fs.readFileSync(input, 'utf-8'))
const files = buildPropsDocs(Object.values(data.components))

fs.rmSync(outDir, {recursive: true, force: true})

for (const [filePath, contents] of files) {
  const target = path.resolve('dist', filePath)
  fs.mkdirSync(path.dirname(target), {recursive: true})
  fs.writeFileSync(target, contents)
}

// eslint-disable-next-line no-console
console.log(`Successfully built ${files.size} props.md files in "dist/docs" from "generated/components.json"`)
