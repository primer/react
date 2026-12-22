import {
  Blankslate,
  Visual,
  Title,
  Heading,
  Description,
  Actions,
  PrimaryAction,
  DefaultAction,
  SecondaryAction,
} from './Blankslate'
import type {
  BlankslateProps,
  BlankslatePolymorphicProps,
  BlankslateState,
  BlankslateVisualProps,
  BlankslateTitleProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslateActionsProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
} from './Blankslate'

const BlankslateContainer: typeof Blankslate & {
  Visual: typeof Visual
  Title: typeof Title
  Heading: typeof Heading
  Description: typeof Description
  Actions: typeof Actions
  PrimaryAction: typeof PrimaryAction
  DefaultAction: typeof DefaultAction
  Link: typeof SecondaryAction
  /**
   * @deprecated Use Blankslate.Link instead.
   */
  SecondaryAction: typeof SecondaryAction
} = Object.assign(Blankslate, {
  Visual,
  Title,
  Heading,
  Description,
  Actions,
  PrimaryAction,
  DefaultAction,
  Link: SecondaryAction,
  SecondaryAction,
})

export {BlankslateContainer as Blankslate}
export type {
  BlankslateProps,
  BlankslatePolymorphicProps,
  BlankslateState,
  BlankslateVisualProps,
  BlankslateTitleProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslateActionsProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
}
