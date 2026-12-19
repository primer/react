import React from 'react'

import styles from './UnstyledTextInput.module.css'
import {clsx} from 'clsx'

type ToggledUnstyledTextInputProps = React.ComponentPropsWithoutRef<'input'> & {
  as?: React.ElementType
}

const UnstyledTextInput = React.forwardRef<HTMLInputElement, ToggledUnstyledTextInputProps>(function UnstyledTextInput(
  {as: Component = 'input', className, ...rest},
  forwardRef,
) {
  return <Component ref={forwardRef} {...rest} className={clsx(className, styles.Input)} />
})
UnstyledTextInput.displayName = 'UnstyledTextInput'

export default UnstyledTextInput
