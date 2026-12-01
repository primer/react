import {defineComponent} from '../docs/component'

export default defineComponent({
  id: 'action_menu',
  name: 'ActionMenu',
  status: 'beta',
  a11yReviewed: '2025-01-08',
  importPath: '@primer/react',
  props: [
    {
      name: 'children',
      type: 'Array<React.ReactElement>',
      required: true,
      description: 'Recommended: `ActionMenu.Button` or `ActionMenu.Anchor` with `ActionMenu.Overlay`',
    },
    {
      name: 'open',
      type: 'boolean',
      defaultValue: 'false',
      description:
        'If defined, will control the open/closed state of the overlay. Must be used in conjuction with `onOpenChange`.',
      required: false,
    },
    {
      name: 'onOpenChange',
      type: '(open: boolean) => void',
      description:
        'If defined, will control the open/closed state of the overlay. Must be used in conjuction with `open`.',
      required: false,
    },
    {
      name: 'anchorRef',
      type: 'React.RefObject<HTMLElement>',
      description: 'Useful for defining an external anchor',
      required: false,
    },
  ],
  subcomponents: [
    {
      name: 'ActionMenu.Button',
      props: [{name: 'children', type: 'React.ReactElement', required: true}],
      passthrough: {element: 'Button', url: '/react/Button'},
      displayName: 'Button',
    },
    {
      name: 'ActionMenu.Anchor',
      props: [
        {
          name: 'children',
          type: 'React.ReactElement',
          required: true,
          description: 'Accepts a single child element',
        },
        {name: 'id', type: 'string', required: false},
      ],
      displayName: 'Anchor',
    },
    {
      name: 'ActionMenu.Overlay',
      props: [
        {name: 'children', type: 'React.ReactNode', required: true},
        {name: 'align', type: 'start | center | end', defaultValue: 'start', required: false},
        {
          name: 'side',
          type: "| 'inside-top' | 'inside-bottom' | 'inside-left' | 'inside-right' | 'inside-center' | 'outside-top' | 'outside-bottom' | 'outside-left' | 'outside-right'",
          defaultValue: "'outside-bottom'",
          description: 'Controls which side of the anchor the menu will appear',
          required: false,
        },
        {
          name: 'onPositionChange',
          type: '({ position }: { position: AnchorPosition }) => void',
          description: 'Callback that is called when the position of the overlay changes',
          required: false,
        },
        {
          name: 'preventFocusOnClose',
          type: 'boolean',
          defaultValue: 'false',
          description:
            'If true, focus will not be returned to the anchor or returnFocusRef when the menu closes. Consumers must manage focus themselves.',
          required: false,
        },
        {
          name: 'data-test-id',
          type: 'unknown',
          required: false,
          description: 'ID to use for React testing utilities.',
        },
        {name: 'anchorSide', type: 'AnchorSide', required: false},
        {name: 'bottom', type: 'Property.Bottom<string | number>', required: false},
        {name: 'data-component', type: 'string', required: false},
        {
          name: 'height',
          type: "'auto' | 'fit-content' | 'initial' | 'large' | 'medium' | 'small' | 'xlarge' | 'xsmall'",
          required: false,
        },
        {name: 'ignoreClickRefs', type: 'Array<React.RefObject<HTMLElement | null>>', required: false},
        {name: 'initialFocusRef', type: 'React.RefObject<HTMLElement | null>', required: false},
        {name: 'left', type: 'Property.Left<string | number>', required: false},
        {
          name: 'maxHeight',
          type: "'fit-content' | 'large' | 'medium' | 'small' | 'xlarge' | 'xsmall'",
          required: false,
        },
        {name: 'maxWidth', type: "'large' | 'medium' | 'small' | 'xlarge' | 'xxlarge'", required: false},
        {name: 'onClickOutside', type: '(e: TouchOrMouseEvent) => void', required: false},
        {name: 'onEscape', type: '(e: KeyboardEvent) => void', required: false},
        {name: 'overflow', type: "'auto' | 'hidden' | 'scroll' | 'visible'", required: false},
        {name: 'portalContainerName', type: 'string', required: false},
        {name: 'position', type: 'Property.Position', required: false},
        {name: 'preventFocusOnOpen', type: 'boolean', required: false},
        {name: 'preventOverflow', type: 'boolean', required: false},
        {name: 'responsiveVariant', type: "'fullscreen'", required: false},
        {name: 'returnFocusRef', type: 'React.RefObject<HTMLElement | null>', required: false},
        {name: 'right', type: 'Property.Right<string | number>', required: false},
        {name: 'role', type: 'AriaRole', required: false},
        {name: 'top', type: 'Property.Top<string | number>', required: false},
        {
          name: 'variant',
          type: "ResponsiveValue<'anchored', 'anchored' | 'fullscreen'>",
          required: false,
          description: 'Optional prop to set variant for narrow screen sizes',
        },
        {name: 'visibility', type: "'hidden' | 'visible'", required: false},
        {name: 'width', type: "'auto' | 'large' | 'medium' | 'small' | 'xlarge' | 'xxlarge'", required: false},
        {name: 'as', type: "'div'", required: false},
        {name: 'className', type: 'string', required: false},
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
      passthrough: {element: 'Overlay', url: '/react/Overlay'},
      displayName: 'Overlay',
    },
    {
      name: 'ActionMenu.Divider',
      displayName: 'Divider',
      props: [
        {name: 'className', type: 'string', required: false},
        {name: 'style', type: 'React.CSSProperties', required: false},
      ],
    },
  ],
})
