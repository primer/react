import {createRef} from 'react'
import {LogoGithubIcon} from '@primer/octicons-react'
import Autocomplete from '.'

export function itemWithIconElements() {
  return (
    <>
      <label htmlFor="autocompleteId" id="autocompleteLabel">
        Autocomplete field
      </label>
      <Autocomplete id="autocompleteId">
        <Autocomplete.Overlay>
          <Autocomplete.Menu
            aria-labelledby="autocompleteLabel"
            selectedItemIds={[]}
            items={[
              {text: 'Item1', id: 'item-1', leadingVisual: <LogoGithubIcon />, trailingVisual: <LogoGithubIcon />},
            ]}
          ></Autocomplete.Menu>
        </Autocomplete.Overlay>
      </Autocomplete>
    </>
  )
}

export function overlayAcceptsDeprecatedOverlayProps() {
  return (
    <Autocomplete>
      <Autocomplete.Overlay overlayProps={{width: 'large', maxHeight: 'small'}}>
        <Autocomplete.Menu aria-labelledby="autocompleteLabel" selectedItemIds={[]} items={[]} />
      </Autocomplete.Overlay>
    </Autocomplete>
  )
}

export function overlayAcceptsOverlayPropsDirectly() {
  return (
    <Autocomplete>
      <Autocomplete.Overlay width="large" maxHeight="small">
        <Autocomplete.Menu aria-labelledby="autocompleteLabel" selectedItemIds={[]} items={[]} />
      </Autocomplete.Overlay>
    </Autocomplete>
  )
}

export function overlayAcceptsDivRef() {
  return (
    <Autocomplete>
      <Autocomplete.Overlay ref={createRef<HTMLDivElement>()}>
        <Autocomplete.Menu aria-labelledby="autocompleteLabel" selectedItemIds={[]} items={[]} />
      </Autocomplete.Overlay>
    </Autocomplete>
  )
}

export function overlayRejectsOtherElementRef() {
  return (
    <Autocomplete>
      {/* @ts-expect-error ref must be an HTMLDivElement ref */}
      <Autocomplete.Overlay ref={createRef<HTMLSpanElement>()}>
        <Autocomplete.Menu aria-labelledby="autocompleteLabel" selectedItemIds={[]} items={[]} />
      </Autocomplete.Overlay>
    </Autocomplete>
  )
}
