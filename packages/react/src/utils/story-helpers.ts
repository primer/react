import type React from 'react'
import type CheckboxGroup from '../CheckboxGroup'
import type FormControl from '../FormControl'
import type {ComponentProps} from './types'
import type {ArgTypes} from '@storybook/react'
import type {InputType} from 'storybook/internal/csf'
import type {Icon} from '@primer/octicons-react'

type CheckboxOrRadioGroupWrapperArgs = Omit<ComponentProps<typeof CheckboxGroup>, 'ref'>
type CheckboxOrRadioGroupLabelArgs = Omit<ComponentProps<typeof CheckboxGroup.Label>, 'ref'> & {
  labelChildren?: React.ReactNode
}
type CheckboxOrRadioGroupCaptionArgs = Omit<ComponentProps<typeof CheckboxGroup.Caption>, 'ref'> & {
  captionChildren?: React.ReactNode
}
type CheckboxOrRadioGroupValidationMessageArgs = Omit<ComponentProps<typeof CheckboxGroup.Validation>, 'ref'> & {
  validationChildren?: React.ReactNode
}
export type CheckboxOrRadioGroupArgs = CheckboxOrRadioGroupWrapperArgs &
  CheckboxOrRadioGroupLabelArgs &
  CheckboxOrRadioGroupCaptionArgs &
  CheckboxOrRadioGroupValidationMessageArgs

type FormControlParentArgs = Pick<ComponentProps<typeof FormControl>, 'required' | 'disabled'>
type FormControlLabelArgs = Omit<ComponentProps<typeof FormControl.Label>, 'as' | 'ref'> & {
  labelChildren?: React.ReactNode
}
type FormControlCaptionArgs = Omit<ComponentProps<typeof FormControl.Caption>, 'ref'> & {
  captionChildren?: React.ReactNode
}
type FormControlValidationMessageArgs = Omit<ComponentProps<typeof FormControl.Validation>, 'ref'> & {
  validationChildren?: React.ReactNode
}
export type FormControlArgs<TInputProps = unknown> = FormControlParentArgs &
  FormControlLabelArgs &
  FormControlCaptionArgs &
  Partial<FormControlValidationMessageArgs> & // partial because we don't pass use validation for checkbox or radio
  Omit<TInputProps, keyof FormControlValidationMessageArgs>

export const inputWrapperArgTypes: ArgTypes<Record<string, unknown>> = {
  block: {
    control: {
      type: 'boolean',
    },
  },
  contrast: {
    control: {
      type: 'boolean',
    },
  },
  disabled: {
    control: {
      type: 'boolean',
    },
  },
  placeholder: {
    control: {
      type: 'text',
    },
  },
  size: {
    name: 'size (input)', // TODO: remove '(input)'
    options: ['small', 'medium', 'large'],
    control: {type: 'radio'},
  },
  validationStatus: {
    options: ['error', 'success', undefined],
    control: {type: 'radio'},
  },
}

const textInputArgTypesUnsorted: ArgTypes<Record<string, unknown>> = {
  ...inputWrapperArgTypes,
  loading: {
    control: {
      type: 'boolean',
    },
  },
  loaderPosition: {
    options: ['auto', 'leading', 'trailing'],
    control: {
      type: 'radio',
    },
  },
  monospace: {
    control: {
      type: 'boolean',
    },
  },
}

// Alphabetize and optionally categorize the props
export const getTextInputArgTypes = (category?: string) =>
  Object.keys(textInputArgTypesUnsorted)
    .sort()
    .reduce<Record<string, unknown>>((obj, key) => {
      obj[key] = category
        ? {
            // have to do weird type casting so we can spread the object
            ...(textInputArgTypesUnsorted[key] as {[key: string]: unknown}),
            table: {
              category,
            },
          }
        : textInputArgTypesUnsorted[key]
      return obj
    }, {})

export const textInputExcludedControlKeys = ['as', 'icon', 'leadingVisual', 'trailingVisual', 'trailingAction']

export const textInputWithTokensArgTypes: ArgTypes<Record<string, unknown>> = {
  hideTokenRemoveButtons: {
    type: 'boolean',
    table: {
      category: 'TextInputWithTokens props',
    },
  },
  maxHeight: {
    type: 'string',
    description: 'Any valid value for the CSS max-height property',
    table: {
      category: 'TextInputWithTokens props',
    },
  },
  preventTokenWrapping: {
    type: 'boolean',
    table: {
      category: 'TextInputWithTokens props',
    },
  },
  size: {
    name: 'size (token size)',
    options: ['small', 'medium', 'large', 'xlarge'],
    control: {
      type: 'radio',
    },
    table: {
      category: 'TextInputWithTokens props',
    },
  },
  visibleTokenCount: {
    type: 'number',
    table: {
      category: 'TextInputWithTokens props',
    },
  },
}

export const formControlArgs: FormControlArgs = {
  required: false,
  disabled: false,
  labelChildren: 'Label',
  visuallyHidden: false,
  captionChildren: '',
  validationChildren: '',
  variant: 'error',
}

export const formControlArgTypes: ArgTypes<Record<string, unknown>> = {
  // FormControl
  required: {
    control: {
      type: 'boolean',
    },
    table: {
      category: 'FormControl',
    },
  },
  disabled: {
    control: {
      type: 'boolean',
    },
    table: {
      category: 'FormControl',
    },
  },

  // FormControl.Label
  labelChildren: {
    name: 'children',
    type: 'string',
    table: {
      category: 'FormControl.Label',
    },
  },
  visuallyHidden: {
    type: 'boolean',
    table: {
      category: 'FormControl.Label',
    },
  },

  // FormControl.Caption
  captionChildren: {
    name: 'children',
    type: 'string',
    table: {
      category: 'FormControl.Caption',
    },
  },

  // FormControl.Validation
  validationChildren: {
    name: 'children',
    type: 'string',
    table: {
      category: 'FormControl.Validation',
    },
  },
  variant: {
    control: {
      type: 'radio',
    },
    options: ['error', 'success'],
    table: {
      category: 'FormControl.Validation',
    },
  },
}

const formControlArgTypeKeys = Object.keys(formControlArgTypes) as Array<keyof typeof formControlArgTypes>

export const formControlArgTypesWithoutValidation = formControlArgTypeKeys.reduce<
  Partial<Record<keyof typeof formControlArgTypes, InputType>>
>((acc, key) => {
  if (formControlArgTypes[key].table?.category !== 'FormControl.Validation') {
    acc[key] = formControlArgTypes[key]
  }
  return acc
}, {})

export const getFormControlArgsByChildComponent = ({
  captionChildren,
  disabled,
  labelChildren,
  required,
  validationChildren,
  variant,
  visuallyHidden,
}: FormControlArgs) => ({
  parentArgs: {disabled, required},
  labelArgs: {visuallyHidden, children: labelChildren},
  captionArgs: {children: captionChildren},
  validationArgs: {children: validationChildren, variant},
})

// Use this function for icon options in the controls. Desired icons are passed in as an array of Octicons
export const OcticonArgType = (iconList: Icon[]) => {
  const icons = iconList.reduce<Record<string, Icon>>((obj, icon) => {
    obj[icon.displayName || 'Icon'] = icon
    return obj
  }, {})

  return {
    options: Object.keys(icons),
    control: {
      type: 'select' as const,
    },
    mapping: icons,
  }
}
