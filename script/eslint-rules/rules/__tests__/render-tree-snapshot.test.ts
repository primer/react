import rule from '../render-tree-snapshot.ts'
import {error, ruleTester} from './rule-tester.ts'

ruleTester.run('render-tree-snapshot', rule, {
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
