import React from 'react'
import {clsx} from 'clsx'
import buttonClasses from '../../Button/ButtonBase.module.css'
import {RenderPart} from '../../internal/components/RenderPart'
import LegacyAction, {type TextInputActionProps} from '../../internal/components/TextInputInnerAction'
import actionClasses from '../../internal/components/TextInputInnerAction.module.css'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../../internal/utils/renderPart'
import {Tooltip} from '../../TooltipV2'
import {TextInputContext, type TextInputRenderProps, type TextInputState} from './TextInputContext'
import {getCustomActionState} from './textInputUtils'
import classes from './TextInput.module.css'

type ActionOwnProps = Omit<TextInputActionProps, keyof React.ComponentPropsWithRef<'button'>> & {
  /** Accessible name and tooltip text. */
  'aria-label'?: string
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

export const TextInputTrailingAction = React.forwardRef<HTMLButtonElement, TextInputTrailingActionProps>(
  function TextInputTrailingAction(
    {as: Component, render, icon: Icon, tooltipDirection, className, variant = 'invisible', ...props},
    ref,
  ) {
    const context = React.useContext(TextInputContext)
    if (render === undefined && Component === undefined) {
      // Outside a Root, the action is the configured TextInput's `trailingAction` and keeps its markup.
      if (!context) return <LegacyAction {...props} {...{icon: Icon, tooltipDirection, className, variant}} ref={ref} />
      return (
        <LegacyAction
          disabled={context.options.disabled}
          data-component="TextInput.TrailingAction"
          data-icon-only={Boolean(Icon && !props.children)}
          {...props}
          {...{icon: Icon, tooltipDirection, variant}}
          className={clsx(className, classes.Action)}
          ref={ref}
        />
      )
    }
    // An explicit `disabled={undefined}` on the part enables it inside a disabled Root.
    const as = Component ?? 'button'
    const {disabled, iconOnly, tooltip, nativeButton} = getCustomActionState({
      as,
      render,
      hasIcon: Boolean(Icon),
      children: props.children,
      label: props['aria-label'],
      disabled: {disabled: context?.options.disabled, ...props}.disabled,
    })
    const element = (
      <RenderPart
        type="button"
        data-size="small"
        data-variant={variant}
        data-no-visuals="true"
        data-icon-only={iconOnly}
        {...props}
        disabled={disabled}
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
          state: context?.state ?? standaloneState,
          renderChildren: content => (iconOnly && Icon ? <Icon /> : content),
        }}
      />
    )
    return (
      <span className={clsx('TextInput-action', actionClasses.TextInputAction)} data-component="TextInput.Action">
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
) as PolymorphicRenderComponent<'button', ActionOwnProps, ActionRenderProps, TextInputState>
