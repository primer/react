import React from 'react'
import Text from '../Text'
import Octicon from '../Octicon'
import {AlertIcon, type IconProps} from '@primer/octicons-react'
import classes from './SelectPanel.module.css'
import {clsx} from 'clsx'
import {AriaStatus} from '../live-region'
import {useFeatureFlag} from '../FeatureFlags'

export type SelectPanelMessageProps = {
  /** Body text of the message. */
  children: React.ReactNode
  /** Title of the message. */
  title: string
  /** The kind of message. `error` and `warning` show an alert icon unless `icon` is set. */
  variant: 'empty' | 'error' | 'warning'
  /** Class name applied to the message container. */
  className?: string
  /**
   * Custom icon to display above the title.
   * When not provided, uses AlertIcon for error/warning states and no icon for empty state.
   */
  icon?: React.ComponentType<IconProps>
  /**
   * Custom action element to display below the message body.
   * This can be used to render interactive elements like buttons or links.
   * Ensure the action element is accessible by providing appropriate ARIA attributes
   * and making it keyboard-navigable.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  action?: React.ReactElement<any>
}

export const SelectPanelMessage: React.FC<SelectPanelMessageProps> = ({
  variant,
  title,
  children,
  className,
  icon: CustomIcon,
  action,
}) => {
  return (
    <SelectPanelMessageView
      variant={variant}
      title={title}
      className={className}
      icon={CustomIcon || undefined}
      action={action}
      composable={false}
    >
      {children}
    </SelectPanelMessageView>
  )
}

interface SelectPanelMessageBaseProps extends Omit<React.ComponentPropsWithoutRef<'div'>, 'title'> {
  children: React.ReactNode
  variant: 'empty' | 'error' | 'warning'
  icon?: React.ComponentType<IconProps>
  action?: React.ReactNode
}

export type ComposableSelectPanelMessageProps = SelectPanelMessageBaseProps &
  ({size?: 'full'; title: string} | {size: 'inline'; title?: string})

export const ComposableSelectPanelMessage = React.forwardRef<HTMLDivElement, ComposableSelectPanelMessageProps>(
  function ComposableSelectPanelMessage(props, ref) {
    const composable = useFeatureFlag('primer_react_select_panel_composable_adapter')
    return <SelectPanelMessageView {...props} ref={ref} composable={composable} />
  },
)

const SelectPanelMessageView = React.forwardRef<
  HTMLDivElement,
  ComposableSelectPanelMessageProps & {composable: boolean}
>(function SelectPanelMessageView(
  {variant, title, size = 'full', children, className, icon: CustomIcon, action, hidden, composable, ...props},
  ref,
) {
  const IconComponent = CustomIcon ?? (variant !== 'empty' ? AlertIcon : undefined)
  const content = (
    <>
      {(!composable || title) && (
        <Text className={classes.MessageTitle} data-component="SelectPanel.MessageTitle">
          {title}
          {composable ? ' ' : null}
        </Text>
      )}
      <Text className={classes.MessageBody} data-component="SelectPanel.MessageBody">
        {children}
      </Text>
    </>
  )
  return (
    <div
      {...props}
      ref={ref}
      hidden={hidden}
      className={clsx(classes.Message, className)}
      data-size={composable ? size : undefined}
      data-variant={composable ? variant : undefined}
      data-has-icon={composable && IconComponent ? '' : undefined}
      data-component="SelectPanel.Message"
    >
      {IconComponent && (
        <Octicon
          icon={IconComponent}
          className={classes.MessageIcon}
          data-variant={variant}
          data-component="SelectPanel.MessageIcon"
        />
      )}
      {composable ? (
        <AriaStatus
          key={hidden ? 'hidden' : 'visible'}
          announceOnShow
          hidden={hidden}
          className={classes.MessageContent}
        >
          {content}
        </AriaStatus>
      ) : (
        content
      )}
      {action && (
        <div className={classes.MessageAction} data-component="SelectPanel.MessageAction">
          {action}
        </div>
      )}
    </div>
  )
})
