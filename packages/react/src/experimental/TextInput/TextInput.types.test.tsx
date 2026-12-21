import React from 'react'
import {expectTypeOf} from 'vitest'
import {TextInput, type TextInputProps} from './index'

interface ExtendedTextInputProps extends TextInputProps {
  custom?: boolean
}
expectTypeOf<ExtendedTextInputProps>().toExtend<TextInputProps>()

function contracts() {
  const inputRef = React.createRef<HTMLInputElement>()
  const divRef = React.createRef<HTMLDivElement>()
  const spanRef = React.createRef<HTMLSpanElement>()
  const buttonRef = React.createRef<HTMLButtonElement>()
  const Custom = React.forwardRef<HTMLDivElement, {requiredProp: string}>(function Custom(props, ref) {
    return <div {...props} ref={ref} />
  })
  return (
    <>
      <TextInput ref={inputRef} />
      {/* @ts-expect-error the configured TextInput always renders an input */}
      <TextInput as="textarea" />
      {/* @ts-expect-error the configured TextInput requires an input ref */}
      <TextInput ref={divRef} />
      <TextInput.Input
        ref={inputRef}
        onChange={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLInputElement>()}
      />
      <TextInput.Input as="textarea" ref={React.createRef<HTMLTextAreaElement>()} rows={3} />
      <TextInput.Input as={Custom} requiredProp="editor" ref={divRef} />
      <TextInput.Input as={undefined} ref={inputRef} />
      <TextInput.Input render={<div ref={divRef} role="textbox" />} />
      <TextInput.Input render={props => <div {...props} ref={props.ref} />} />
      <TextInput.InputGroup as="div" ref={divRef} />
      <TextInput.InputGroup render={({ref, ...props}) => <div {...props} ref={ref} />} />
      <TextInput.LeadingVisual ref={spanRef} render={({ref, ...props}) => <span {...props} ref={ref} />} />
      <TextInput.TrailingVisual as="div" ref={divRef} />
      <TextInput.TrailingVisual render={({ref, ...props}) => <div {...props} ref={ref} />} />
      <TextInput.CharacterCounter as="div" ref={divRef} />
      <TextInput.CharacterCounter render={({ref, ...props}) => <span {...props} ref={ref} />} />
      <TextInput.TrailingAction ref={buttonRef} aria-label="Copy" />
      <TextInput.TrailingAction as="a" href="#" ref={React.createRef<HTMLAnchorElement>()} />
      <TextInput.TrailingAction as="a" href="#" disabled={false} />
      <TextInput.TrailingAction render={({ref, ...props}) => <button type="button" {...props} ref={ref} />} />
      {/* @ts-expect-error a default input requires an input ref */}
      <TextInput.Input ref={divRef} />
      {/* @ts-expect-error custom target keeps its required props */}
      <TextInput.Input as={Custom} />
      {/* @ts-expect-error as and render are mutually exclusive */}
      <TextInput.Input as="input" render={<input />} />
      {/* @ts-expect-error a context-only root has no DOM ref */}
      <TextInput.Root ref={divRef} />
      {/* @ts-expect-error composed sizing uses size */}
      <TextInput.Root variant="small" />
      {/* @ts-expect-error Input owns the value */}
      <TextInput.Root value="query" />
      {/* @ts-expect-error Input owns the initial value */}
      <TextInput.Root defaultValue="query" />
    </>
  )
}
void contracts
