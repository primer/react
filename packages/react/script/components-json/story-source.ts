import {generate} from '@babel/generator'
import {parse} from '@babel/parser'
import {traverse} from '@babel/core'
import {isExpression} from '@babel/types'
import type {
  ArrowFunctionExpression,
  Expression,
  FunctionDeclaration,
  FunctionExpression,
  Identifier,
  ObjectExpression,
} from '@babel/types'
import {pascalCase} from 'change-case'
import glob from 'fast-glob'
import fs from 'node:fs'
import prettier from '@prettier/sync'

/**
 * Returns an object mapping story names to their source code
 *
 * @example
 * getStorySourceCode('src/components/Button/Button.stories.tsx')
 * // {Default: '<Button>Button</Button>'}
 */
export function getStorySourceCode(filepath: string) {
  if (!fs.existsSync(filepath)) {
    return {}
  }

  const code = fs.readFileSync(filepath, 'utf-8')

  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  })

  const stories: Record<string, string> = {}

  traverse(ast, {
    ExportNamedDeclaration(path) {
      const varDeclaration = path.node.declaration

      let id: Identifier | null = null
      let func: ArrowFunctionExpression | FunctionDeclaration | FunctionExpression | null = null

      if (varDeclaration?.type === 'VariableDeclaration') {
        id = varDeclaration.declarations[0].id as Identifier
        const init = varDeclaration.declarations[0].init
        if (init?.type === 'ArrowFunctionExpression') {
          func = init
        } else if (init?.type === 'ObjectExpression') {
          func = getRenderFunction(init)
        } else if (
          init?.type === 'CallExpression' &&
          init.callee.type === 'MemberExpression' &&
          init.callee.property.type === 'Identifier' &&
          init.callee.property.name === 'story'
        ) {
          const storyConfig = init.arguments.at(0)
          if (storyConfig?.type === 'ArrowFunctionExpression' || storyConfig?.type === 'FunctionExpression') {
            func = storyConfig
          } else if (storyConfig?.type === 'ObjectExpression') {
            func = getRenderFunction(storyConfig)
          }
        }
      } else if (varDeclaration?.type === 'FunctionDeclaration') {
        id = varDeclaration.id as Identifier
        func = varDeclaration
      }

      if (!id || !func) {
        return
      }

      const code = prettier
        .format(generate(func).code, {
          parser: 'typescript',
          singleQuote: true,
          trailingComma: 'all',
          semi: false,
        })
        .trim()
        .replace(/;$/, '')
        .replace(/^;/, '')

      const name = id.name
      stories[name] = code
    },
  })

  return stories
}

export function getStoryName(id: string) {
  const parts = id.split('--')
  return pascalCase(parts[parts.length - 1])
}

function getRenderFunction(storyObject: ObjectExpression) {
  const renderProperty = storyObject.properties.find(property => {
    return property.type === 'ObjectProperty' && property.key.type === 'Identifier' && property.key.name === 'render'
  })

  if (renderProperty?.type === 'ObjectProperty') {
    const renderFunction = renderProperty.value
    if (renderFunction.type === 'ArrowFunctionExpression' || renderFunction.type === 'FunctionExpression') {
      return renderFunction
    }
  }

  return null
}

function parseStoryFile(filepath: string) {
  return parse(fs.readFileSync(filepath, 'utf-8'), {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  })
}

function unwrapExpression(node: Expression): Expression {
  if (node.type === 'TSAsExpression' || node.type === 'TSSatisfiesExpression') {
    return unwrapExpression(node.expression)
  }
  return node
}

function getTitle(object: ObjectExpression): string | null {
  for (const property of object.properties) {
    if (
      property.type === 'ObjectProperty' &&
      property.key.type === 'Identifier' &&
      property.key.name === 'title' &&
      property.value.type === 'StringLiteral'
    ) {
      return property.value.value
    }
  }
  return null
}

/**
 * Returns the `title` from a story file's meta, declared with either `preview.meta({...})` or `export default {...}`.
 */
export function getStoryTitle(filepath: string): string | null {
  const ast = parseStoryFile(filepath)
  const objects = new Map<string, ObjectExpression>()
  let title: string | null = null

  traverse(ast, {
    CallExpression(path) {
      const {callee} = path.node
      const config = path.node.arguments.at(0)
      if (
        title === null &&
        callee.type === 'MemberExpression' &&
        callee.property.type === 'Identifier' &&
        callee.property.name === 'meta' &&
        config?.type === 'ObjectExpression'
      ) {
        title = getTitle(config)
      }
    },
    VariableDeclarator(path) {
      const {id, init} = path.node
      if (id.type === 'Identifier' && init) {
        const value = unwrapExpression(init)
        if (value.type === 'ObjectExpression') {
          objects.set(id.name, value)
        }
      }
    },
    ExportDefaultDeclaration(path) {
      const {declaration} = path.node
      if (title !== null) {
        return
      }
      if (declaration.type === 'Identifier') {
        const object = objects.get(declaration.name)
        title = object ? getTitle(object) : null
        return
      }
      if (isExpression(declaration)) {
        const value = unwrapExpression(declaration)
        if (value.type === 'ObjectExpression') {
          title = getTitle(value)
        }
      }
    },
  })

  return title
}

/**
 * Matches Storybook's `sanitize` from `storybook/internal/csf`, which converts a story title into a story ID prefix.
 */
export function sanitizeStoryTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '')
}

/**
 * Returns a function that finds the source code for a Storybook story ID among the story files in `src/`.
 */
export function createStorySourceResolver(pattern = 'src/**/*.stories.tsx') {
  const files = new Map<string, Array<string>>()
  for (const filepath of glob.sync(pattern)) {
    const title = getStoryTitle(filepath)
    if (title === null) {
      continue
    }
    const prefix = sanitizeStoryTitle(title)
    files.set(prefix, [...(files.get(prefix) ?? []), filepath])
  }

  return function getSourceCode(id: string): string | undefined {
    const separator = id.lastIndexOf('--')
    const storyName = getStoryName(id)
    for (const filepath of files.get(id.slice(0, separator)) ?? []) {
      const code = getStorySourceCode(filepath)[storyName]
      if (code) {
        return code
      }
    }
    return undefined
  }
}
