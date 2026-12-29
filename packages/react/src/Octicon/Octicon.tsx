import type {IconProps} from '@primer/octicons-react'
import React from 'react'

/**
 * @deprecated Use the icon component directly from `@primer/octicons-react` instead
 */
export type OcticonProps = {
  /** The [Octicon](https://primer.style/octicons/) icon component to render. */
  icon: React.ElementType
  /**
   * Passed through to the icon component. Has no effect on icons from `@primer/octicons-react`, which always render an `<svg>`.
   */
  as?: React.ElementType
} & IconProps

/**
 * @deprecated Use the icon component directly from `@primer/octicons-react` instead
 */
const Octicon = React.forwardRef((props: OcticonProps, ref: React.Ref<SVGSVGElement>) => {
  const {icon: IconComponent, ...rest} = props
  return <IconComponent {...rest} ref={ref} />
})

export default Octicon
