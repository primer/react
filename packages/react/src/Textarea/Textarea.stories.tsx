import preview from '../../.storybook/preview'
import type {TextareaProps} from '.'
import FormControl from '../FormControl'
import Textarea, {DEFAULT_TEXTAREA_COLS, DEFAULT_TEXTAREA_RESIZE, DEFAULT_TEXTAREA_ROWS} from '.'
import type {FormControlArgs} from '../utils/story-helpers'
import {formControlArgTypes, formControlArgs, getFormControlArgsByChildComponent} from '../utils/story-helpers'

const meta = preview.meta({
  title: 'Components/Textarea',
  component: Textarea,
})

export const Playground = meta.story({
  render: (args: FormControlArgs<TextareaProps>) => {
    const {parentArgs, labelArgs, captionArgs, validationArgs} = getFormControlArgsByChildComponent(args)
    return (
      <form>
        <FormControl {...parentArgs}>
          <FormControl.Label {...labelArgs} />
          <Textarea {...args} />
          {captionArgs.children && <FormControl.Caption {...captionArgs} />}
          {validationArgs.children && validationArgs.variant && (
            <FormControl.Validation {...validationArgs} variant={validationArgs.variant} />
          )}
        </FormControl>
      </form>
    )
  },
  args: {
    ...formControlArgs,
    block: false,
    cols: DEFAULT_TEXTAREA_COLS,
    disabled: false,
    autoSize: false,
    resize: DEFAULT_TEXTAREA_RESIZE,
    contrast: false,
    rows: DEFAULT_TEXTAREA_ROWS,
    validationStatus: undefined,
  },
  argTypes: {
    block: {
      control: {type: 'boolean'},
    },
    cols: {
      control: {type: 'number'},
    },
    disabled: {
      control: {type: 'boolean'},
    },
    autoSize: {
      control: {type: 'boolean'},
    },
    resize: {
      options: ['none', 'both', 'horizontal', 'vertical'],
      control: {type: 'radio'},
    },
    contrast: {
      control: {type: 'boolean'},
    },
    rows: {
      control: {type: 'number'},
    },
    validationStatus: {
      options: ['error', 'success'],
      control: {type: 'radio'},
    },
    ...formControlArgTypes,
  },
})

export const Default = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea />
    </FormControl>
  </form>
))
