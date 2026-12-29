import type React from 'react'
import type {PublicComponentProps} from '../PublicComponent/PublicComponent'

type PolymorphicComponent<As, Props> = (props: Props & {as?: As}) => React.ReactElement | null

export type RenamedProps = PublicComponentProps

export type ExtendedProps = {extra?: boolean} & PublicComponentProps

const Renamed = (() => <button type="button" />) as PolymorphicComponent<'button', RenamedProps>

const Extended = (() => <span />) as PolymorphicComponent<'span', ExtendedProps>

export const Polymorphics = Object.assign(() => null, {Renamed, Extended})
