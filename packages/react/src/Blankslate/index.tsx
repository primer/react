import {Blankslate, Visual, Heading, Description, PrimaryAction, DefaultAction, SecondaryAction} from './Blankslate'
import type {
  BlankslateProps,
  BlankslateVisualProps,
  BlankslateHeadingProps,
  BlankslateDescriptionProps,
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
} from './Blankslate'

const BlankslateContainer: typeof Blankslate & {
  Visual: typeof Visual
  Heading: typeof Heading
  Description: typeof Description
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
  BlankslatePrimaryActionProps,
  BlankslateDefaultActionProps,
  BlankslateLinkProps,
  BlankslateSecondaryActionProps,
}
