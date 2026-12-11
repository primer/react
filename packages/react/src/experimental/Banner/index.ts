import {
  Banner as BannerImpl,
  BannerTitle,
  BannerDescription,
  BannerPrimaryAction,
  BannerSecondaryAction,
  BannerActions,
} from './Banner'
import type {
  BannerProps,
  BannerPolymorphicProps,
  BannerTitleProps,
  BannerDescriptionProps,
  BannerPrimaryActionProps,
  BannerSecondaryActionProps,
  BannerActionsProps,
} from './Banner'
import {BannerRoot, BannerVisual, BannerContainer, BannerContent, BannerClose} from './BannerParts'

export {
  BannerRoot,
  BannerVisual,
  BannerContainer,
  BannerContent,
  BannerClose,
  BannerTitle,
  BannerDescription,
  BannerPrimaryAction,
  BannerSecondaryAction,
  BannerActions,
}
export type {
  BannerRootProps,
  BannerVisualProps,
  BannerContainerProps,
  BannerContentProps,
  BannerCloseProps,
  BannerState,
  BannerRenderProps,
  BannerCloseRenderProps,
} from './BannerParts'

export const Banner = Object.assign(BannerImpl, {
  Root: BannerRoot,
  Visual: BannerVisual,
  Container: BannerContainer,
  Content: BannerContent,
  Actions: BannerActions,
  Close: BannerClose,
  Title: BannerTitle,
  Description: BannerDescription,
  PrimaryAction: BannerPrimaryAction,
  SecondaryAction: BannerSecondaryAction,
})

export type {
  BannerProps,
  BannerPolymorphicProps,
  BannerTitleProps,
  BannerDescriptionProps,
  BannerPrimaryActionProps,
  BannerSecondaryActionProps,
  BannerActionsProps,
}
