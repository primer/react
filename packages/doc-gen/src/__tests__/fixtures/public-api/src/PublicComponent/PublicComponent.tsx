import type {InternalHandler, InternalSmallSize, InternalTone, PublicSize} from '../types'

type Variants = {kind: 'a'; mode?: InternalTone} | {kind: 'b'; mode?: InternalTone}

export function PublicComponent(
  props: {
    size?: PublicSize
    smallSize?: InternalSmallSize
    tone?: InternalTone
    tones?: InternalTone[]
    onPick?: InternalHandler<string>
  } & Variants,
) {
  return <div>{props.size}</div>
}
