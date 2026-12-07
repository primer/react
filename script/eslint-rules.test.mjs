/* eslint-disable github/unescaped-html-literal -- RuleTester fixtures are JSX strings */
import {describe, it} from 'node:test'
import {RuleTester} from 'eslint'
import tseslint from 'typescript-eslint'
import {rules} from './eslint-rules/index.mjs'

RuleTester.describe = describe
RuleTester.it = it
const tester = new RuleTester({
  languageOptions: {parser: tseslint.parser, parserOptions: {ecmaFeatures: {jsx: true}}},
})
const error = {messageId: 'found'}

tester.run('own-live-region', rules['own-live-region'], {
  valid: ['<AriaStatus>Saved</AriaStatus>', '// aria-live in a comment\nconst a = 1', '<div role="dialog" />'],
  invalid: [
    {code: '<div aria-live="polite" />', errors: [error]},
    {code: '<div role="alert" />', errors: [error]},
    {code: "<div role={'status'} />", errors: [error]},
    {code: "el.setAttribute('aria-live', 'polite')", errors: [error]},
  ],
})

tester.run('console-warning', rules['console-warning'], {
  valid: ["warning(true, 'bad')", "console.log('ok')"],
  invalid: [
    {code: "console.warn('bad')", errors: [error]},
    {code: "console.error('bad')", errors: [error]},
  ],
})

tester.run('element-type-check', rules['element-type-check'], {
  valid: ['const slots = useSlots(children, {icon: Icon})', "if (event.type === 'click') {}"],
  invalid: [
    {code: 'if (child.type === Item) {}', errors: [error]},
    {code: 'if (React.isValidElement(child)) {}', errors: [error]},
  ],
})

tester.run('render-tree-snapshot', rules['render-tree-snapshot'], {
  valid: [
    "expect(getByRole('button')).toMatchSnapshot()",
    "expect(container.querySelector('button')).toMatchSnapshot()",
    'expect(container.firstChild).toMatchSnapshot()',
    'expect(renderHook(() => 1).result).toMatchSnapshot()',
    'expect(value).toEqual(container)',
  ],
  invalid: [
    {code: 'expect(container).toMatchSnapshot()', errors: [error]},
    {code: 'expect(component.container).toMatchSnapshot()', errors: [error]},
    {code: 'expect(document.body).toMatchSnapshot()', errors: [error]},
    {code: 'expect(render(<Button />).container).toMatchSnapshot()', errors: [error]},
    {
      code: "import {render as HTMLRender} from '@testing-library/react'\nexpect(HTMLRender(<Label />)).toMatchSnapshot()",
      languageOptions: {sourceType: 'module'},
      errors: [error],
    },
    {code: 'expect(asFragment()).toMatchInlineSnapshot()', errors: [error]},
  ],
})
