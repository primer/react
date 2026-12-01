import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'button',
  name: 'Button',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'alignContent',
      type: "'start' | 'center'",
      description: 'Content alignment for when visuals are present.',
      required: false,
    },
    {
      name: 'as',
      type: 'React.ElementType',
      defaultValue: "'button'",
      description: 'Element or component to render instead of the default <button>.',
      required: false,
    },
    {
      name: 'href',
      type: 'string',
      description: 'URL to link to when the button renders as an anchor.',
      required: false,
    },
    {name: 'block', type: 'boolean', description: 'Allow button width to fill its container.', required: false},
    {name: 'children', required: false, type: 'React.ReactNode', description: 'The content of the button.'},
    {name: 'count', type: 'number', description: 'For counter buttons, the number to display.', required: false},
    {
      name: 'inactive',
      type: 'boolean',
      description:
        "Whether the button looks visually disabled, but can still accept all the same interactions as an enabled button.\nThis is intended to be used when a system error such as an outage prevents the button from performing its usual action.\nInactive styles are slightly different from disabled styles because inactive buttons need to have an accessible color contrast ratio. This is because inactive buttons can have tooltips or perform an action such as opening a dialog explaining why it's inactive.\nIf both `disabled` and `inactive` are true, `disabled` takes precedence.",
      required: false,
    },
    {
      name: 'leadingVisual',
      type: 'React.ElementType',
      description: 'A visual to display before the button text.',
      required: false,
    },
    {
      name: 'loading',
      type: 'boolean',
      description:
        'When true, the button is in a loading state and displays a spinner. The button automatically announces its loading state to screen readers through a built-in, visually hidden live region. Do not add a separate `aria-live` loading message for the button, as that would cause a duplicate announcement.',
      required: false,
    },
    {
      name: 'loadingAnnouncement',
      type: 'string',
      defaultValue: "'Loading'",
      description:
        'The text announced to screen readers through the built-in, visually hidden live region when the button enters its loading state. Requires the `loading` prop to be true.',
      required: false,
    },
    {
      name: 'ref',
      type: 'React.RefObject<HTMLButtonElement>',
      required: false,
      description: 'Ref to the default <button>.',
    },
    {
      name: 'size',
      type: "'small'\n| 'medium'\n| 'large'",
      defaultValue: "'medium'",
      required: false,
      description: 'Size of the button and fontSize of the text in the button',
    },
    {
      name: 'trailingVisual',
      type: 'React.ElementType',
      description: 'A visual to display after the button text.',
      required: false,
    },
    {
      name: 'trailingAction',
      type: 'React.ElementType',
      description: 'Trailing action appears to the right of the trailing visual and is always locked to the end',
      required: false,
    },
    {
      name: 'variant',
      type: "'default'\n| 'primary'\n| 'danger'\n| 'invisible'\n| 'link'",
      defaultValue: "'default'",
      description: 'Change the visual style of the button.',
      required: false,
    },
    {
      name: 'labelWrap',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Whether the button label should wrap to multiple lines of it is longer than the button width.',
      required: false,
    },
    {
      name: 'disabled',
      type: 'boolean',
      description:
        'Avoid disabling buttons because it will make them inaccessible to users who rely on keyboard navigation. Buttons that are disabled can not be clicked, selected, or navigated through.',
      required: false,
    },
  ],
  subcomponents: [],
  passthrough: {element: 'button', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attributes'},
})
