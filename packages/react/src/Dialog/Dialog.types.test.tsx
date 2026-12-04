import React from 'react'
import {Dialog} from './Dialog'

/* Dialog Version 2? */

export function shouldAcceptCallWithNoProps() {
  return <Dialog onClose={() => null} />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <Dialog onClose={() => null} backgroundColor="tomato" />
}

export function shouldAcceptNativeDialogProps() {
  return (
    <Dialog
      onClose={() => null}
      id="settings"
      aria-describedby="help"
      onClick={event => {
        const target: HTMLDivElement = event.currentTarget
        target.focus()
      }}
    >
      <Dialog.CloseButton
        onClose={() => null}
        ref={React.createRef<HTMLButtonElement>()}
        disabled
        aria-label="Dismiss"
      />
      <Dialog.Buttons buttons={[]} ref={React.createRef<HTMLDivElement>()} role="group" aria-label="Actions" />
    </Dialog>
  )
}
