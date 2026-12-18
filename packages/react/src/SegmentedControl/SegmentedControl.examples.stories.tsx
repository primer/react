import preview from '../../.storybook/preview'
import {SegmentedControl} from '.'
import {EyeIcon, FileCodeIcon, PeopleIcon} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Components/SegmentedControl/Examples',
  component: SegmentedControl,
})

export const WithDisabledButtons = meta.story(() => (
  <SegmentedControl aria-label="File view">
    <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingIcon={EyeIcon} disabled>
      Preview
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Raw'} leadingIcon={FileCodeIcon}>
      Raw
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Blame'} leadingIcon={PeopleIcon} aria-disabled={true}>
      Blame
    </SegmentedControl.Button>
  </SegmentedControl>
))
