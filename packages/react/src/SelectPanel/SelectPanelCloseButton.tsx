import React from 'react'
import {XIcon} from '@primer/octicons-react'
import {IconButton, type IconButtonProps} from '../Button'
import {useSelectPanelContext} from './SelectPanelContext'
import {Part, PartElement, type PartProps, type PartComponent} from '../internal/components/Part'
import {mergeProps} from '../utils/mergeProps'

type CloseButtonOwnProps = Omit<IconButtonProps, keyof React.ComponentPropsWithRef<'button'> | 'as' | 'icon'> & {
  children?: never
  'aria-label'?: string
  'aria-labelledby'?: string
}
export interface SelectPanelCloseButtonState {
  open: boolean
  disabled: boolean
}
export type SelectPanelCloseButtonProps = PartProps<'button', CloseButtonOwnProps, SelectPanelCloseButtonState>

export const SelectPanelCloseButton = React.forwardRef<HTMLButtonElement, SelectPanelCloseButtonProps>(
  function SelectPanelCloseButton(
    {
      as,
      render,
      'aria-label': ariaLabel = 'Close',
      'aria-labelledby': ariaLabelledBy,
      type = 'button',
      variant = 'invisible',
      ...props
    },
    ref,
  ) {
    const state = useSelectPanelContext()
    const buttonProps = mergeProps(
      {
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
          if (!event.defaultPrevented && !props.disabled && !props.loading) {
            state.dismiss('close', event)
            event.preventDefault()
          }
        },
      },
      props,
    )
    return (
      <Part
        as={as}
        render={render}
        defaultAs="button"
        state={{open: state.open, disabled: Boolean(props.disabled || props.loading)}}
      >
        <IconButton
          {...buttonProps}
          as={PartElement}
          icon={XIcon}
          {...(ariaLabelledBy
            ? {'aria-labelledby': ariaLabelledBy, 'aria-label': undefined}
            : {'aria-label': ariaLabel})}
          variant={variant}
          type={props.loading ? 'button' : type}
          ref={ref}
        />
      </Part>
    )
  },
) as PartComponent<'button', CloseButtonOwnProps, SelectPanelCloseButtonState>
