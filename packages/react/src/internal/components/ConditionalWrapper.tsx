import type React from 'react'

export const ConditionalWrapper: React.FC<
  React.PropsWithChildren<React.ComponentPropsWithoutRef<'div'> & {if: boolean; as?: 'div' | 'span'}>
> = props => {
  const {if: condition, as: Component = 'div', children, ...rest} = props

  if (condition) return <Component {...rest}>{children}</Component>
  else return <>{children}</>
}
