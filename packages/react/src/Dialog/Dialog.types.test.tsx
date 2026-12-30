import {createRef, type ComponentProps} from 'react'
import {expectTypeOf} from 'vitest'
import {Dialog} from './Dialog'

/* Dialog Version 2? */

export function shouldAcceptCallWithNoProps() {
  return <Dialog onClose={() => null} />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <Dialog onClose={() => null} backgroundColor="tomato" />
}

export function shouldInferSubtitleRefFromElement() {
  return (
    <>
      <Dialog.Subtitle
        ref={node => {
          expectTypeOf(node).toEqualTypeOf<HTMLHeadingElement | null>()
        }}
      />
      <Dialog.Subtitle
        as="p"
        ref={node => {
          expectTypeOf(node).toEqualTypeOf<HTMLParagraphElement | null>()
        }}
      />
      {/* @ts-expect-error Subtitle only supports h2 and p */}
      <Dialog.Subtitle as="div" />
    </>
  )
}

export function shouldRejectSubtitleRefsForOtherElements() {
  return (
    <>
      {/* @ts-expect-error Subtitle refs must match a supported element */}
      <Dialog.Subtitle ref={createRef<HTMLButtonElement>()} />
      {/* @ts-expect-error Paragraph subtitles reject unrelated element refs */}
      <Dialog.Subtitle as="p" ref={createRef<HTMLButtonElement>()} />
    </>
  )
}

export function shouldExtractDefaultSubtitleProps() {
  const props: ComponentProps<typeof Dialog.Subtitle> = {children: 'Description'}
  return <Dialog.Subtitle {...props} />
}
