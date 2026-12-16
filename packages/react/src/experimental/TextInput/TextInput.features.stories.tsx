import React from 'react'
import preview from '../../../.storybook/preview'
import {TextInput} from './index'
import FormControl from '../../FormControl'
import {ChevronUpIcon, ChevronDownIcon, SearchIcon} from '@primer/octicons-react'
import {action} from 'storybook/actions'
import {expect} from 'storybook/test'
import classes from './TextInput.features.stories.module.css'

const meta = preview.meta({
  title: 'Experimental/Components/TextInput/Features',
  component: TextInput,
})

type EditorHandle = {view: {contentDOM: HTMLDivElement}}
const Editor = React.forwardRef<
  EditorHandle,
  {contentAttributes: React.HTMLAttributes<HTMLElement>; readOnly: boolean}
>(function Editor({contentAttributes, readOnly}, ref) {
  const content = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => ({view: {contentDOM: content.current!}}))
  return (
    <div className={classes.Editor}>
      <div
        {...contentAttributes}
        ref={content}
        className={classes.EditorContent}
        role="textbox"
        contentEditable={!readOnly}
        suppressContentEditableWarning
      />
    </div>
  )
})

export const CustomEditor = meta.story({
  args: {validationStatus: 'error'},
  render: ({validationStatus}) => (
    <FormControl required>
      <FormControl.Label>Search expression</FormControl.Label>
      <TextInput.Root validationStatus={validationStatus} block>
        <TextInput.InputGroup>
          <TextInput.Input
            onInput={action('Editor input')}
            render={({ref, type: _type, className: _className, disabled, ...props}) => (
              <Editor
                readOnly={Boolean(disabled)}
                contentAttributes={props}
                // Return the callback's cleanup so React 19 can run it.
                ref={handle => (typeof ref === 'function' ? ref(handle?.view.contentDOM ?? null) : undefined)}
              />
            )}
          />
        </TextInput.InputGroup>
      </TextInput.Root>
      {validationStatus === 'error' ? (
        <FormControl.Validation variant="error">Enter a valid search expression</FormControl.Validation>
      ) : null}
    </FormControl>
  ),
  play: async ({canvas, userEvent, args}) => {
    const editor = canvas.getByRole('textbox', {name: /Search expression/})
    await userEvent.click(editor)
    await userEvent.keyboard('path:src')
    await expect(editor).toHaveTextContent('path:src')
    if (args.validationStatus === 'error') await expect(editor).toHaveAttribute('aria-invalid', 'true')
  },
})

export const FindBar = meta.story(() => (
  <FormControl>
    <FormControl.Label>Find in file</FormControl.Label>
    <TextInput.Root>
      <TextInput.InputGroup>
        <TextInput.LeadingVisual>
          <SearchIcon />
        </TextInput.LeadingVisual>
        <TextInput.Input onChange={action('Find')} />
        <TextInput.TrailingVisual>3 of 12</TextInput.TrailingVisual>
        <TextInput.TrailingAction icon={ChevronUpIcon} aria-label="Previous match" onClick={action('Previous')} />
        <TextInput.TrailingAction icon={ChevronDownIcon} aria-label="Next match" onClick={action('Next')} />
      </TextInput.InputGroup>
    </TextInput.Root>
  </FormControl>
))

export const Disabled = meta.story({args: {disabled: true, 'aria-label': 'Search files', defaultValue: 'README'}})
export const Loading = meta.story({args: {loading: true, 'aria-label': 'Search files', loaderText: 'Loading files'}})
export const Small = meta.story({args: {size: 'small', 'aria-label': 'Search files'}})
export const Large = meta.story({args: {size: 'large', 'aria-label': 'Search files'}})
export const ErrorState = meta.story({name: 'Error', args: {validationStatus: 'error', 'aria-label': 'Search files'}})
export const Success = meta.story({args: {validationStatus: 'success', 'aria-label': 'Search files'}})
