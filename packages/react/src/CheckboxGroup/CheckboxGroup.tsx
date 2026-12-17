import type {ChangeEvent, ChangeEventHandler} from 'react'
import React from 'react'
import type {CheckboxOrRadioGroupProps} from '../internal/components/CheckboxOrRadioGroup'
import CheckboxOrRadioGroup from '../internal/components/CheckboxOrRadioGroup'
import CheckboxOrRadioGroupCaption from '../internal/components/CheckboxOrRadioGroup/CheckboxOrRadioGroupCaption'
import CheckboxOrRadioGroupLabel from '../internal/components/CheckboxOrRadioGroup/CheckboxOrRadioGroupLabel'
import CheckboxOrRadioGroupValidation from '../internal/components/CheckboxOrRadioGroup/CheckboxOrRadioGroupValidation'
import {useRenderForcingRef} from '../hooks'
import FormControl from '../FormControl'
import Checkbox from '../Checkbox/Checkbox'
import {CheckboxGroupContext} from './CheckboxGroupContext'
import {isSlot} from '../utils/is-slot'
import type {FCWithSlotMarker} from '../utils/types'

export type CheckboxGroupProps = {
  /**
   * An onChange handler that gets called when any of the checkboxes change
   */
  onChange?: (selected: string[], e?: ChangeEvent<HTMLInputElement>) => void
} & CheckboxOrRadioGroupProps

type FormControlOption = React.ReactElement<{children?: React.ReactNode}>

function getFormControlOptions(children: React.ReactNode, mode: 'list' | 'selection'): (FormControlOption | null)[] {
  return React.Children.toArray(children).flatMap(child => {
    if (!React.isValidElement<FormControlOption['props']>(child)) return [null]
    if (child.type === FormControl || (mode === 'selection' && isSlot(child, FormControl))) return [child]
    // A fragment adds no DOM wrapper, unlike a component identified by a slot marker.
    if (mode === 'list' && child.type === React.Fragment) return getFormControlOptions(child.props.children, mode)
    return [null]
  })
}

function canRenderOptionsAsList(children: React.ReactNode): boolean {
  const options = getFormControlOptions(children, 'list')
  return options.length > 0 && options.every(Boolean)
}

const CheckboxGroup: FCWithSlotMarker<React.PropsWithChildren<CheckboxGroupProps>> = ({
  children,
  disabled,
  onChange,
  ...rest
}) => {
  const formControlComponentChildren = getFormControlOptions(children, 'selection').flatMap(
    formControl => formControl?.props.children,
  )

  const checkedCheckboxes = React.Children.toArray(formControlComponentChildren)
    .filter(child => React.isValidElement(child) && (child.type === Checkbox || isSlot(child, Checkbox)))
    .map(
      checkbox =>
        React.isValidElement(checkbox) &&
        (checkbox.props.checked || checkbox.props.defaultChecked) &&
        checkbox.props.value,
    )
    .filter(Boolean)
  const [selectedCheckboxValues, setSelectedCheckboxValues] = useRenderForcingRef<string[]>(checkedCheckboxes)

  const updateSelectedCheckboxes: ChangeEventHandler<HTMLInputElement> = e => {
    const {value, checked} = e.currentTarget

    if (checked) {
      setSelectedCheckboxValues([...(selectedCheckboxValues.current || []), value])
      return
    }

    setSelectedCheckboxValues((selectedCheckboxValues.current || []).filter(selectedValue => selectedValue !== value))
  }

  return (
    <CheckboxGroupContext.Provider
      value={{
        disabled,
        onChange: e => {
          if (onChange) {
            updateSelectedCheckboxes(e)
            onChange(selectedCheckboxValues.current || [], e)
          }
        },
      }}
    >
      <CheckboxOrRadioGroup
        data-component="CheckboxGroup"
        disabled={disabled}
        {...rest}
        canRenderOptionsAsList={canRenderOptionsAsList}
      >
        {children}
      </CheckboxOrRadioGroup>
    </CheckboxGroupContext.Provider>
  )
}

export {CheckboxGroupContext}

export default Object.assign(CheckboxGroup, {
  Caption: CheckboxOrRadioGroupCaption,
  Label: CheckboxOrRadioGroupLabel,
  Validation: CheckboxOrRadioGroupValidation,
})
