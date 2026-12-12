import React from 'react'

import styles from './UnstyledTextInput.module.css'
import {clsx} from 'clsx'
import {PartElement} from './Part'
import {usePartScope} from './PartContext'

type ToggledUnstyledTextInputProps = React.ComponentPropsWithoutRef<'input'>

const UnstyledTextInput = React.forwardRef<HTMLInputElement, ToggledUnstyledTextInputProps>(function UnstyledTextInput(
  {className, ...rest},
  forwardRef,
) {
  const Input = usePartScope('input') ? PartElement : 'input'
  return <Input ref={forwardRef} {...rest} className={clsx(className, styles.Input)} />
})
UnstyledTextInput.displayName = 'UnstyledTextInput'

export default UnstyledTextInput
