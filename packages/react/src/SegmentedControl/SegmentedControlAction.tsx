import React, {createContext, useContext, useId} from 'react'
import type {ElementType} from 'react'
import {createPortal} from 'react-dom'
import {ActionList} from '../ActionList'
import {IconButton} from '../Button'
import type {WithSlotMarker} from '../utils/types'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import classes from './SegmentedControl.module.css'
import {SegmentedControlContext} from './SegmentedControlContext'
import type {ActionEntry} from './SegmentedControlContext'
import {useSegmentedControlRender} from './SegmentedControlRender'
import type {PartProps, PartRender, PolymorphicPart} from './SegmentedControlRender'
import {mergeProps} from '../utils/mergeProps'

export interface SegmentedControlActionOwnProps {
  /**
   * Accessible label for the action icon button.
   */
  label: string
  /**
   * The icon rendered by the action button.
   */
  icon: ElementType
  /**
   * The handler that gets called when the action button is clicked.
   */
  onClick?: () => void
  /**
   * Whether the action is disabled.
   */
  disabled?: boolean
  /**
   * Whether the action is in a loading state.
   */
  loading?: boolean
}

interface ActionState {
  disabled: boolean
  loading: boolean
}

export type SegmentedControlActionProps = PartProps<'button', SegmentedControlActionOwnProps, ActionState>

const ActionTargetContext = createContext<{
  as?: 'button'
  render?: PartRender<'button', ActionState>
  state: ActionState
}>({state: {disabled: false, loading: false}})

const ActionTarget = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>(
  function ActionTarget(props, ref) {
    const {as, render, state} = useContext(ActionTargetContext)
    const targetProps = mergeProps(
      {
        onClick(event: React.MouseEvent<HTMLButtonElement>) {
          if (state.disabled || state.loading) event.preventDefault()
        },
      },
      props,
    )
    return useSegmentedControlRender('button', as, render, targetProps, state, ref)
  },
)

interface SegmentedControlMenuActionProps {
  children?: React.ReactNode
  onClick?: (event: React.MouseEvent<HTMLElement>) => void
  onKeyPress?: (event: React.KeyboardEvent<HTMLElement>) => void
  'aria-disabled'?: boolean
  'aria-labelledby'?: string
  'aria-describedby'?: string
  className?: string
  role?: string
  tabIndex?: number
}

const SegmentedControlMenuActionTarget: React.FC<SegmentedControlMenuActionProps> = ({children, ...props}) => (
  <div {...props} data-component="SegmentedControl.Action">
    {children}
  </div>
)

export function SegmentedControlMenuAction({disabled, icon: Icon, label, loading, onClick}: ActionEntry) {
  return (
    <>
      <ActionList.Divider />
      <ActionList.Item
        role="menuitem"
        disabled={disabled}
        loading={loading}
        _PrivateItemWrapper={SegmentedControlMenuActionTarget}
        onSelect={event => {
          event.preventDefault()
          onClick?.()
        }}
      >
        <ActionList.LeadingVisual>
          <Icon />
        </ActionList.LeadingVisual>
        {label}
      </ActionList.Item>
    </>
  )
}

const SegmentedControlAction = React.forwardRef<HTMLButtonElement, SegmentedControlActionProps>(
  function SegmentedControlAction(
    {
      as,
      render,
      disabled,
      icon,
      label,
      loading,
      onClick,
      className,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      ...rest
    },
    ref,
  ) {
    const context = useContext(SegmentedControlContext)
    const registerAction = context?.registerAction
    const id = useId()
    useIsomorphicLayoutEffect(
      () => registerAction?.({id, label, icon, disabled, loading, onClick}),
      [registerAction, id, label, icon, disabled, loading, onClick],
    )

    const inline = (
      <div className={classes.ActionItem} data-component="SegmentedControl.Action">
        <ActionTargetContext.Provider
          value={{as, render, state: {disabled: Boolean(disabled), loading: Boolean(loading)}}}
        >
          <IconButton
            as={ActionTarget}
            {...(ariaLabelledby ? {'aria-labelledby': ariaLabelledby} : {'aria-label': ariaLabel ?? label})}
            className={className ? `${classes.ActionButton} ${className}` : classes.ActionButton}
            disabled={disabled}
            icon={icon}
            loading={loading}
            onClick={() => onClick?.()}
            variant="invisible"
            {...rest}
            ref={ref}
          />
        </ActionTargetContext.Provider>
      </div>
    )

    if (!context) return inline
    return context.inlineActionTarget && context.actionId === id
      ? createPortal(inline, context.inlineActionTarget)
      : null
  },
) as WithSlotMarker<PolymorphicPart<'button', SegmentedControlActionOwnProps, ActionState, 'button'>>

SegmentedControlAction.displayName = 'SegmentedControl.Action'

export default SegmentedControlAction

SegmentedControlAction.__SLOT__ = Symbol('SegmentedControl.Action')
