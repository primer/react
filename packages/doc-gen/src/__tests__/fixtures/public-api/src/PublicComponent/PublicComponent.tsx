import type {InternalHandler, InternalSmallSize, InternalTone, PublicSize} from '../types'

type Variants = {kind: 'a'; mode?: InternalTone} | {kind: 'b'; mode?: InternalTone}

export type PublicComponentProps = {
  size?: PublicSize
  smallSize?: InternalSmallSize
  tone?: InternalTone
  tones?: InternalTone[]
  onPick?: InternalHandler<string>
} & Variants

export function PublicComponent(props: PublicComponentProps) {
  return <div>{props.size}</div>
}
