import {
  Blankslate,
  Visual,
  Heading,
  Description,
  Actions,
  PrimaryAction,
  DefaultAction,
  SecondaryAction,
} from './Blankslate'
import type {
  BlankslateProps,
  BlankslateVisualProps,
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
  BlankslateVisualProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslateActionsProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
}
