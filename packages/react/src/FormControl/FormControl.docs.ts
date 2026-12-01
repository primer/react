import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'form_control',
  name: 'FormControl',
  status: 'alpha',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'children',
      type: 'FormControl.Label | FormControl.Caption | FormControl.Validation | Autocomplete | TextInput | TextInputWithTokens | Select',
      required: true,
    },
    {
      name: 'disabled',
      type: 'boolean',
      defaultValue: 'false',
      description: 'Whether the control allows user input',
      required: false,
    },
    {
      name: 'id',
      type: 'string',
      defaultValue: 'a generated string',
      description:
        'The unique identifier for this control. Used to associate the label, validation text, and caption text',
      required: false,
    },
    {
      name: 'required',
      type: 'boolean',
      defaultValue: 'false',
      description: 'If true, the user must specify a value for the input before the owning form can be submitted',
      required: false,
    },
    {
      name: 'layout',
      type: "'vertical' | 'horizontal'",
      description:
        'The direction the content flows.\nVertical layout is used by default, and horizontal layout is used for checkbox and radio inputs.',
      defaultValue: 'vertical',
      required: false,
    },
    {
      name: 'className',
      type: 'string',
      description: 'Class name(s) for custom styling.',
      required: false,
    },
    {
      name: 'ref',
      type: 'React.RefObject<HTMLDivElement>',
      required: false,
      description:
        'Allows getting a ref to the component instance.\nOnce the component unmounts, React will set `ref.current` to `null`\n(or call the ref with `null` if you passed a callback ref).',
    },
    {name: 'style', type: 'React.CSSProperties', required: false},
  ],
  subcomponents: [
    {
      name: 'FormControl.Label',
      props: [
        {
          name: 'visuallyHidden',
          type: 'boolean',
          defaultValue: 'false',
          description: 'Whether the label should be visually hidden',
          required: false,
        },
        {
          name: 'as',
          type: "'label' | 'legend' | 'span'",
          defaultValue: "'label'",
          description:
            "The label element can be changed to a 'legend' when it's being used to label a fieldset, or a 'span' when it's being used to label an element that is not a form input. For example: when using a FormControl to render a labeled SegementedControl, the label should be a 'span'",
          required: false,
        },
        {
          name: 'requiredText',
          type: 'string',
          defaultValue: "'*'",
          description: 'The text to display when the field is required',
          required: false,
        },
        {
          name: 'requiredIndicator',
          type: 'boolean',
          defaultValue: 'true',
          description:
            'Whether to show or hide the required text in the accessibility tree, the required text is still shown visually.',
          required: false,
        },
        {
          name: 'htmlFor',
          type: 'string',
          description:
            "This prop may be used to override the `htmlFor` set from FormControl's React Context.\nThe unique identifier for the associated input",
          required: false,
        },
        {
          name: 'id',
          type: 'string',
          description:
            "When `as` prop is 'label', it may be used to override the `htmlFor` given to the `<label>` element by FormControl's React Context.\nWhen 'as' prop is 'legend' or 'span', it is used as the `id` for the element.",
          required: false,
        },
        {
          name: 'className',
          type: 'string',
          description: 'Class name(s) for custom styling.',
          required: false,
        },
        {name: 'disabled', type: 'boolean', required: false},
        {name: 'required', type: 'boolean', required: false},
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
      displayName: 'Label',
    },
    {
      name: 'FormControl.Caption',
      props: [
        {
          name: 'id',
          type: 'string',
          description: "Custom ID to override the ID set by FormControl's React Context",
          required: false,
        },
        {
          name: 'children',
          type: 'React.ReactNode',
          description: 'The content (usually just text) that is rendered to give contextual info about the field',
          required: false,
        },
        {name: 'className', type: 'string', required: false},
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
      displayName: 'Caption',
    },
    {
      name: 'FormControl.Validation',
      props: [
        {
          name: 'children',
          type: 'React.ReactNode',
          description:
            'The content (usually just text) that is rendered to give contextual info about the validation result for the field',
          required: false,
        },
        {
          name: 'variant',
          type: "'error' | 'success'",
          required: true,
          description: 'Changes the visual style to match the validation status',
        },
        {
          name: 'id',
          type: 'string',
          description: "May be used to override the ID assigned by FormControl's React Context",
          required: false,
        },
        {name: 'className', type: 'string', required: false},
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
      displayName: 'Validation',
    },
    {
      name: 'FormControl.LeadingVisual',
      props: [
        {
          name: 'children',
          type: 'React.ReactNode',
          description: "The visual to render before the choice input's label",
          required: false,
        },
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
      displayName: 'LeadingVisual',
    },
  ],
})
