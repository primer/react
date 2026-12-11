import React from 'react'
import {useFeatureFlag} from '../FeatureFlags'
import {Banner as LegacyBanner} from './index'
import {Banner as ExperimentalBanner} from '../experimental/Banner'
import type {
  BannerProps,
  BannerTitleProps,
  BannerDescriptionProps,
  BannerPrimaryActionProps,
  BannerSecondaryActionProps,
} from './index'

const NextTitle = ExperimentalBanner.Title as typeof LegacyBanner.Title
const NextPrimaryAction = ExperimentalBanner.PrimaryAction as typeof LegacyBanner.PrimaryAction
const NextSecondaryAction = ExperimentalBanner.SecondaryAction as typeof LegacyBanner.SecondaryAction

const BannerRolloutContext = React.createContext<boolean | undefined>(undefined)

function useBannerParts() {
  const enabled = useFeatureFlag('primer_react_banner_parts')
  const rootEnabled = React.useContext(BannerRolloutContext)
  return rootEnabled ?? enabled
}

const BannerImpl = React.forwardRef<HTMLElement, BannerProps>(function Banner(props, ref) {
  const enabled = useFeatureFlag('primer_react_banner_parts')
  const Component = enabled ? ExperimentalBanner : LegacyBanner
  return (
    <BannerRolloutContext.Provider value={enabled}>
      <Component {...props} ref={ref} />
    </BannerRolloutContext.Provider>
  )
})

function BannerTitle<As extends 'h2' | 'h3' | 'h4' | 'h5' | 'h6'>(props: BannerTitleProps<As>) {
  const enabled = useBannerParts()
  const Component = enabled ? NextTitle : LegacyBanner.Title
  return <Component {...props} />
}

function BannerDescription(props: BannerDescriptionProps) {
  const enabled = useBannerParts()
  const Component = enabled ? ExperimentalBanner.Description : LegacyBanner.Description
  return <Component {...props} />
}

const BannerPrimaryAction = React.forwardRef<HTMLButtonElement, BannerPrimaryActionProps>(
  function BannerPrimaryAction(props, ref) {
    const enabled = useBannerParts()
    const Component = enabled ? NextPrimaryAction : LegacyBanner.PrimaryAction
    return <Component {...props} ref={ref} />
  },
) as typeof LegacyBanner.PrimaryAction

const BannerSecondaryAction = React.forwardRef<HTMLButtonElement, BannerSecondaryActionProps>(
  function BannerSecondaryAction(props, ref) {
    const enabled = useBannerParts()
    const Component = enabled ? NextSecondaryAction : LegacyBanner.SecondaryAction
    return <Component {...props} ref={ref} />
  },
) as typeof LegacyBanner.SecondaryAction

export const Banner = Object.assign(BannerImpl, {
  Title: BannerTitle,
  Description: BannerDescription,
  PrimaryAction: BannerPrimaryAction,
  SecondaryAction: BannerSecondaryAction,
})

export type {
  BannerProps,
  BannerTitleProps,
  BannerDescriptionProps,
  BannerPrimaryActionProps,
  BannerSecondaryActionProps,
}
