import React from 'react'
import {clsx} from 'clsx'
import buttonClasses from '../../Button/ButtonBase.module.css'
import {RenderPart} from '../../internal/components/RenderPart'
import LegacyAction, {type TextInputActionProps} from '../../internal/components/TextInputInnerAction'
import actionClasses from '../../internal/components/TextInputInnerAction.module.css'
import type {PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {Tooltip} from '../../TooltipV2'
import {
  forwardTextInputPart,
  TextInputContext,
  type TextInputRenderProps,
  type TextInputState,
} from './TextInputContext'
import {getCustomActionState} from './textInputUtils'
import classes from './TextInput.module.css'

type ActionOwnProps = Omit<TextInputActionProps, keyof React.ComponentPropsWithRef<'button'>> & {
  /** Accessible name and tooltip text. */
  'aria-label'?: string
  /** Defaults to the field's disabled state. Set `false` to keep the action enabled. */
  disabled?: boolean
}
type ActionRenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & Pick<TextInputRenderProps, 'ref'>
export type TextInputTrailingActionProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  ActionOwnProps,
  ActionRenderProps,
  TextInputState,
  As
>

const standaloneState: TextInputState = {
  size: 'medium',
  disabled: false,
  focused: false,
  loading: false,
  isOverLimit: false,
}

const preventDefault = (event: React.SyntheticEvent) => event.preventDefault()

export const TextInputTrailingAction = forwardTextInputPart<'button', ActionOwnProps, ActionRenderProps>(
  function TextInputTrailingAction(
    {as: Component, render, icon: Icon, tooltipDirection, className, variant = 'invisible', ...props},
    ref,
  ) {
    'use memo'
    const context = React.useContext(TextInputContext)
    const actionDisabled = props.disabled ?? context?.state.disabled
    if (render === undefined && Component === undefined) {
      // Outside a Root, the action is the configured TextInput's `trailingAction` and keeps its markup.
      if (!context) {
        return <LegacyAction {...props} {...{icon: Icon, tooltipDirection, className, variant}} ref={ref} />
      }
      return (
        <LegacyAction
          data-component="TextInput.TrailingAction"
          data-icon-only={Boolean(Icon && !props.children)}
          {...props}
          disabled={actionDisabled}
          {...{icon: Icon, tooltipDirection, variant}}
          className={clsx(className, classes.Action)}
          ref={ref}
        />
      )
    }
    const as = Component ?? 'button'
    const {disabled, iconOnly, tooltip, nativeButton} = getCustomActionState({
      as,
      render,
      hasIcon: Boolean(Icon),
      children: props.children,
      label: props['aria-label'],
      disabled: actionDisabled,
    })
    const element = (
      <RenderPart
        type="button"
        data-size="small"
        data-variant={variant}
        data-no-visuals="true"
        data-icon-only={iconOnly}
        {...props}
        aria-label={tooltip ? undefined : props['aria-label']}
        aria-disabled={!nativeButton && disabled ? true : props['aria-disabled']}
        onClick={disabled ? preventDefault : props.onClick}
        onAuxClick={disabled ? preventDefault : props.onAuxClick}
        ref={ref}
        className={clsx(
          buttonClasses.ButtonBase,
          iconOnly && buttonClasses.IconButton,
          variant === 'invisible' && actionClasses.Invisible,
          classes.Action,
          className,
        )}
        partOptions={{
          name: 'TextInput.TrailingAction',
          as,
          render,
          fixedProps: {disabled},
          state: context?.state ?? standaloneState,
          renderChildren: content => (iconOnly && Icon ? <Icon /> : content),
        }}
      />
    )
    return (
      <span className={actionClasses.TextInputAction} data-component="TextInput.Action">
        {tooltip ? (
          <Tooltip text={tooltip} type="label" direction={tooltipDirection}>
            {element}
          </Tooltip>
        ) : (
          element
        )}
      </span>
    )
  },
)
