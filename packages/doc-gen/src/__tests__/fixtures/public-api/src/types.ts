export type PublicSize = 'small' | 'large'

export type InternalTone = 'neutral' | 'danger'

export type InternalHandler<T> = (value: T) => void

export type InternalSmallSize = Exclude<PublicSize, 'large'>
