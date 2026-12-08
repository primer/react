// Repository ESLint rules, registered as `primer-local` in eslint.config.mjs.
import ownLiveRegion from './rules/own-live-region.mjs'
import consoleWarning from './rules/console-warning.mjs'
import elementTypeCheck from './rules/element-type-check.mjs'
import renderTreeSnapshot from './rules/render-tree-snapshot.mjs'
import noOverlappingProps from './rules/no-overlapping-props.mjs'

export const rules = {
  'own-live-region': ownLiveRegion,
  'console-warning': consoleWarning,
  'element-type-check': elementTypeCheck,
  'render-tree-snapshot': renderTreeSnapshot,
  'no-overlapping-props': noOverlappingProps,
}

export default {meta: {name: 'primer-local'}, rules}
