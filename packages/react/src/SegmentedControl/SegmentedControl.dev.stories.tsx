import preview from '../../.storybook/preview'
import {SegmentedControl} from '.'
import SegmentedControlIconButton from './SegmentedControlIconButton'
import SegmentedControlButton from './SegmentedControlButton'
import {EyeIcon, FileCodeIcon, PeopleIcon} from '@primer/octicons-react'

const excludedControlKeys = ['variant']

const meta = preview.meta({
  title: 'Components/SegmentedControl/Dev',
  component: SegmentedControl,
  subcomponents: {SegmentedControlButton, SegmentedControlIconButton},
  parameters: {controls: {exclude: excludedControlKeys}},
})

export const WithAriaDisabled = meta.story(() => {
  const handleOnClick = () => {
    alert('Button clicked!')
  }

  return (
    <SegmentedControl aria-label="File view" className="testCustomClassnameMono">
      <SegmentedControl.IconButton
        onClick={handleOnClick}
        aria-label={'Preview'}
        aria-disabled={true}
        icon={EyeIcon}
        className="testCustomClassnameColor"
      >
        Preview
      </SegmentedControl.IconButton>
      <SegmentedControl.IconButton
        aria-disabled={true}
        onClick={handleOnClick}
        aria-label={'Raw'}
        icon={FileCodeIcon}
        className="testCustomClassnameColor"
      >
        Raw
      </SegmentedControl.IconButton>
      <SegmentedControl.IconButton
        aria-disabled={true}
        onClick={handleOnClick}
        aria-label={'Blame'}
        icon={PeopleIcon}
        className="testCustomClassnameColor"
      >
        Blame
      </SegmentedControl.IconButton>
    </SegmentedControl>
  )
})

export const WithDisabled = meta.story(() => {
  const handleOnClick = () => {
    alert('Button clicked!')
  }

  return (
    <SegmentedControl aria-label="File view" className="testCustomClassnameMono">
      <SegmentedControl.IconButton
        onClick={handleOnClick}
        aria-label={'Preview'}
        disabled={true}
        icon={EyeIcon}
        className="testCustomClassnameColor"
      >
        Preview
      </SegmentedControl.IconButton>
      <SegmentedControl.IconButton
        disabled={true}
        onClick={handleOnClick}
        aria-label={'Raw'}
        icon={FileCodeIcon}
        className="testCustomClassnameColor"
      >
        Raw
      </SegmentedControl.IconButton>
      <SegmentedControl.IconButton
        disabled={true}
        onClick={handleOnClick}
        aria-label={'Blame'}
        icon={PeopleIcon}
        className="testCustomClassnameColor"
      >
        Blame
      </SegmentedControl.IconButton>
    </SegmentedControl>
  )
})

export const WithCss = meta.story(() => (
  <SegmentedControl aria-label="File view" className="testCustomClassnameMono">
    <SegmentedControl.Button
      defaultSelected
      aria-label={'Preview'}
      leadingVisual={EyeIcon}
      className="testCustomClassnameColor"
    >
      Preview
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon} className="testCustomClassnameColor">
      Raw
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon} className="testCustomClassnameColor">
      Blame
    </SegmentedControl.Button>
  </SegmentedControl>
))
