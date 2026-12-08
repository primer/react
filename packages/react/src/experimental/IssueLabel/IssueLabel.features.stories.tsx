import preview from '../../../.storybook/preview'
import {action} from 'storybook/actions'
import {IssueLabel} from '../IssueLabel'
import {Stack} from '../../Stack'

type IssueLabelStoryArgs = {
  as?: 'a' | 'button' | 'span'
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
  title: 'Experimental/Components/IssueLabel/Features',
  component: IssueLabel,
  args: {
    as: undefined,
  },
})

export const VariantPink = meta.story(() => <IssueLabel variant="pink">Issue label</IssueLabel>)

export const VariantPlum = meta.story(() => <IssueLabel variant="plum">Issue label</IssueLabel>)

export const VariantPurple = meta.story(() => <IssueLabel variant="purple">Issue label</IssueLabel>)

export const VariantIndigo = meta.story(() => <IssueLabel variant="indigo">Issue label</IssueLabel>)

export const VariantBlue = meta.story(() => <IssueLabel variant="blue">Issue label</IssueLabel>)

export const VariantCyan = meta.story(() => <IssueLabel variant="cyan">Issue label</IssueLabel>)

export const VariantTeal = meta.story(() => <IssueLabel variant="teal">Issue label</IssueLabel>)

export const VariantPine = meta.story(() => <IssueLabel variant="pine">Issue label</IssueLabel>)

export const VariantGreen = meta.story(() => <IssueLabel variant="green">Issue label</IssueLabel>)

export const VariantLime = meta.story(() => <IssueLabel variant="lime">Issue label</IssueLabel>)

export const VariantOlive = meta.story(() => <IssueLabel variant="olive">Issue label</IssueLabel>)

export const VariantLemon = meta.story(() => <IssueLabel variant="lemon">Issue label</IssueLabel>)

export const VariantYellow = meta.story(() => <IssueLabel variant="yellow">Issue label</IssueLabel>)

export const VariantOrange = meta.story(() => <IssueLabel variant="orange">Issue label</IssueLabel>)

export const VariantRed = meta.story(() => <IssueLabel variant="red">Issue label</IssueLabel>)

export const VariantCoral = meta.story(() => <IssueLabel variant="coral">Issue label</IssueLabel>)

export const VariantGray = meta.story(() => <IssueLabel variant="gray">Issue label</IssueLabel>)

export const VariantBrown = meta.story(() => <IssueLabel variant="brown">Issue label</IssueLabel>)

export const VariantAuburn = meta.story(() => <IssueLabel variant="auburn">Issue label</IssueLabel>)

export const HexColor = meta.type<{args: IssueLabelStoryArgs & {fillColor: `#${string}`}}>().story({
  render: (args: {fillColor: `#${string}`}) => {
    return <IssueLabel fillColor={args.fillColor}>Issue label</IssueLabel>
  },
  args: {
    fillColor: '#59B200',
    as: 'span',
  },
  argTypes: {
    fillColor: {control: {type: 'color'}},
    variant: {table: {disable: true}},
    children: {table: {disable: true}},
    id: {table: {disable: true}},
    className: {table: {disable: true}},
    onClick: {table: {disable: true}},
    onFocus: {table: {disable: true}},
    as: {table: {disable: true}},
    href: {table: {disable: true}},
  },
})

export const AsLink = meta.story(() => <IssueLabel href="/">Issue label</IssueLabel>)

export const AsButton = meta.story(() => <IssueLabel onClick={action('onClick')}>Issue label</IssueLabel>)

export const GroupOfLabels = meta.story(() => (
  <Stack direction="horizontal" gap="condensed" wrap="wrap">
    <IssueLabel variant="blue">Issue label</IssueLabel>
    <IssueLabel variant="purple">Another label</IssueLabel>
    <IssueLabel variant="green">A third label</IssueLabel>
    <IssueLabel variant="orange">Issue label</IssueLabel>
    <IssueLabel variant="yellow">Another label</IssueLabel>
    <IssueLabel variant="brown">A third label</IssueLabel>
  </Stack>
))
