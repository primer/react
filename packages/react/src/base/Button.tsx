import {forwardRef, type ComponentPropsWithoutRef} from 'react'
import classes from './Button.module.css'
import {mergeProps} from '../utils/mergeProps'

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  commandfor?: string
  command?: string
  disabled?: boolean
  focusableWhenDisabled?: boolean
}

const Button = forwardRef(function Button(
  {disabled, focusableWhenDisabled, type = 'button', ...rest}: ButtonProps,
  ref: React.Ref<HTMLButtonElement>,
) {
  return (
    <button
      ref={ref}
      {...mergeProps(rest, {
        className: classes.BaseButton,
        disabled: focusableWhenDisabled ? false : disabled,
        'aria-disabled': focusableWhenDisabled ? disabled : undefined,
        'data-disabled': disabled ? '' : undefined,
        type,
      })}
    />
  )
})

export {Button}
export type {ButtonProps}
