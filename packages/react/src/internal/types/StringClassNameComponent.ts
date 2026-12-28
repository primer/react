import type {
  ComponentPropsWithRef,
  ElementType,
  ForwardRefExoticComponent,
  ReactElement,
  ReactNode,
  RefAttributes,
} from 'react'
import type {PolymorphicProps} from '../../utils/modern-polymorphic'
import type {ForwardRefComponent, Merge} from '../../utils/polymorphic'

type StringClassName = {
  /**
   * Class name(s) for custom styling.
   */
  className?: string
}

/**
 * A `fixedForwardRef` polymorphic component whose `className` is merged with Primer classes, so it must be a string.
 * The deprecated signature keeps a function `className` from a custom `as` component compiling until the next major.
 */
export type StringClassNamePolymorphicComponent<DefaultElement extends ElementType, OwnProps> = {
  <As extends ElementType = DefaultElement>(
    props: PolymorphicProps<As, DefaultElement, OwnProps & StringClassName> & RefAttributes<unknown>,
  ): ReactNode
  /**
   * @deprecated A function `className` is ignored. Pass a string instead. Function values will be a type error in the next major version.
   */
  <As extends ElementType = DefaultElement>(
    props: PolymorphicProps<As, DefaultElement, OwnProps> & RefAttributes<unknown>,
  ): ReactNode
}

/**
 * `StringClassNamePolymorphicComponent` for components typed with `ForwardRefComponent`. The deprecated signature comes
 * after the string ones, and the default element's signature is repeated last so `React.ComponentProps` is unchanged.
 */
export type StringClassNameForwardRefComponent<DefaultElement extends ElementType, OwnProps> = ForwardRefComponent<
  DefaultElement,
  OwnProps & StringClassName
> & {
  /**
   * @deprecated A function `className` is ignored. Pass a string instead. Function values will be a type error in the next major version.
   */
  <As extends ElementType>(props: Merge<ComponentPropsWithRef<As>, OwnProps & {as: As}>): ReactElement | null
} & ForwardRefExoticComponent<Merge<ComponentPropsWithRef<DefaultElement>, OwnProps & {as?: DefaultElement}>>
