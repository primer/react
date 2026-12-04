import preview from '../../../.storybook/preview'
import {IssueLabel} from '../IssueLabel'

type IssueLabelStoryArgs = {
  as?: 'a' | 'button'
  children?: React.ReactNode
  fillColor?: `#${string}`
  href?: string
  onClick?: React.MouseEventHandler<HTMLButtonElement>
  variant?:
    | 'auburn'
    | 'blue'
    | 'brown'
    | 'coral'
    | 'cyan'
    | 'gray'
    | 'green'
    | 'indigo'
    | 'lemon'
    | 'lime'
    | 'olive'
    | 'orange'
    | 'pine'
    | 'pink'
    | 'plum'
    | 'purple'
    | 'red'
    | 'teal'
    | 'yellow'
}

const meta = preview.type<{args: IssueLabelStoryArgs}>().meta({
  title: 'Experimental/Components/IssueLabel',
  component: IssueLabel,
  args: {
    as: undefined,
  },
})

export const Default = meta.story(() => <IssueLabel>Issue label</IssueLabel>)

export const Playground = meta.story({
  render: args => <IssueLabel {...args} />,
  args: {
    children: 'Issue label',
  },
  argTypes: {
    fillColor: {
      hex: undefined,
      control: {
        type: 'color',
        presetColors: ['black', 'blue', 'brown', 'green', 'orange', 'red', 'salmon', 'white'],
      },
    },
    variant: {
      control: {
        type: 'select',
      },
      options: [
        'auburn',
        'blue',
        'brown',
        'coral',
        'cyan',
        'gray',
        'green',
        'indigo',
        'lemon',
        'lime',
        'olive',
        'orange',
        'pine',
        'pink',
        'plum',
        'purple',
        'red',
        'teal',
        'yellow',
      ],
    },
    as: {
      control: 'inline-radio',
      options: ['button', 'a'],
      if: {
        arg: 'href',
        exists: false,
      },
    },
  },
})
