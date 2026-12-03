import preview from '../../.storybook/preview'
import {useState} from 'react'
import {PlusIcon, EyeIcon, FileCodeIcon, PeopleIcon} from '@primer/octicons-react'
import {SegmentedControl} from '.'
import {Button} from '../Button'
import Text from '../Text'
import {Tooltip} from '../TooltipV2'
import classes from './SegmentedControl.features.stories.module.css'

const meta = preview.meta({
  title: 'Components/SegmentedControl/Features',
  component: SegmentedControl,
})

export const WithIcons = meta.story(() => (
  <SegmentedControl aria-label="File view">
    <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
      Preview
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
      Raw
    </SegmentedControl.Button>
    <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
      Blame
    </SegmentedControl.Button>
  </SegmentedControl>
))

export const WithCounterLabels = meta.story(() => (
  <SegmentedControl aria-label="Issues by label">
    <SegmentedControl.Button defaultSelected count={5}>
      Feature
    </SegmentedControl.Button>
    <SegmentedControl.Button count={3}>Bug</SegmentedControl.Button>
    <SegmentedControl.Button count={10}>Good first issue</SegmentedControl.Button>
  </SegmentedControl>
))

export const VariantSubtle = meta.story({
  render: () => (
    <SegmentedControl aria-label="View" variant="subtle">
      <SegmentedControl.Button defaultSelected count={5}>
        All
      </SegmentedControl.Button>
      <SegmentedControl.Divider />
      <SegmentedControl.Button count={3}>Active</SegmentedControl.Button>
      <SegmentedControl.Button count={10}>Review requests</SegmentedControl.Button>
      <SegmentedControl.Divider />
      <SegmentedControl.Button count={2}>Done</SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: '[variant: subtle] Low emphasis',
})

export const Controlled = meta.story(() => {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const handleChange = (i: number) => {
    setSelectedIndex(i)
  }
  return (
    <SegmentedControl aria-label="File view" onChange={handleChange}>
      <SegmentedControl.Button selected={selectedIndex === 0}>Preview</SegmentedControl.Button>
      <SegmentedControl.Button selected={selectedIndex === 1}>Raw</SegmentedControl.Button>
      <SegmentedControl.Button selected={selectedIndex === 2}>Blame</SegmentedControl.Button>
    </SegmentedControl>
  )
})

function RawViewSegment() {
  return (
    <SegmentedControl.Button value="raw" leadingVisual={FileCodeIcon}>
      Raw
    </SegmentedControl.Button>
  )
}

export const PartsComposition = meta.story(() => {
  const [view, setView] = useState<string | number>('preview')
  return (
    <SegmentedControl
      aria-label="File view"
      value={view}
      onValueChange={({value: next}) => setView(next)}
      variant={{narrow: 'dropdown', regular: 'default'}}
    >
      <SegmentedControl.Button value="preview" leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <RawViewSegment />
      <SegmentedControl.Button
        value="blame"
        leadingVisual={PeopleIcon}
        render={props => (
          <Tooltip text="Show line-by-line authorship">
            <button type="button" {...props} />
          </Tooltip>
        )}
      >
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  )
})

export const VariantNarrowHideLabels = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view" variant={{narrow: 'hideLabels', regular: 'default', wide: 'default'}}>
      <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: '[variant: narrow] Hide labels',
})

export const VariantNarrowActionMenu = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown', regular: 'default', wide: 'default'}}>
      <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: '[variant: narrow] Action menu',
})

export const VariantNarrowActionMenuWithAction = meta.story({
  render: () => {
    const initialViews = [
      {id: 'all', label: 'All'},
      {id: 'active', label: 'Active'},
      {id: 'review-requests', label: 'Review requests'},
      {id: 'done', label: 'Done'},
    ]
    const [views, setViews] = useState(initialViews)
    const [selectedViewId, setSelectedViewId] = useState(initialViews[0].id)

    const handleAddView = () => {
      setViews(currentViews => {
        const viewNumber = currentViews.length - 3
        return [...currentViews, {id: `new-view-${viewNumber}`, label: `New view ${viewNumber}`}]
      })
    }

    const handleChange = (index: number) => {
      const nextSelectedViewId = views.at(index)?.id
      if (nextSelectedViewId) setSelectedViewId(nextSelectedViewId)
    }

    const handleReset = () => {
      setViews(initialViews)
      setSelectedViewId(initialViews[0].id)
    }

    return (
      <>
        <SegmentedControl
          aria-label="View"
          onChange={handleChange}
          variant={{narrow: 'dropdown', regular: 'subtle', wide: 'subtle'}}
        >
          {views.flatMap(view => [
            ...(view.label === 'Active' ? [<SegmentedControl.Divider key={`${view.label}-divider`} />] : []),
            <SegmentedControl.Button key={view.id} selected={view.id === selectedViewId}>
              {view.label}
            </SegmentedControl.Button>,
          ])}
          <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={handleAddView} />
        </SegmentedControl>
        <Button className={classes.ResetButton} size="small" onClick={handleReset}>
          Reset views
        </Button>
      </>
    )
  },
  name: '[variant: narrow] Action menu with trailing action',
})

export const FullwidthNarrow = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view" fullWidth={{narrow: true, regular: false, wide: false}}>
      <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: '[fullWidth: narrow]',
})

export const FullwidthRegular = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view" fullWidth={{narrow: false, regular: true, wide: false}}>
      <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: '[fullWidth: regular]',
})

export const FullwidthAll = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view" fullWidth>
      <SegmentedControl.Button defaultSelected aria-label={'Preview'} leadingVisual={EyeIcon}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Raw'} leadingVisual={FileCodeIcon}>
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Button aria-label={'Blame'} leadingVisual={PeopleIcon}>
        Blame
      </SegmentedControl.Button>
    </SegmentedControl>
  ),
  name: 'Full width',
})

export const IconOnly = meta.story({
  render: () => (
    <SegmentedControl aria-label="File view">
      <SegmentedControl.IconButton defaultSelected aria-label={'Preview'} icon={EyeIcon} />
      <SegmentedControl.IconButton aria-label={'Raw'} icon={FileCodeIcon} />
      <SegmentedControl.IconButton aria-label={'Blame'} icon={PeopleIcon} />
    </SegmentedControl>
  ),
  name: 'Icon only',
})

export const AssociatedWithALabelAndCaption = meta.story({
  render: () => (
    <div className={classes.LabelAndCaptionContainer}>
      <div className={classes.LabelAndCaption}>
        <Text className={classes.TextLargeBold} id="scLabel-vert" style={{display: 'block'}}>
          File view
        </Text>
        <Text className={classes.TextMediumSubtle} id="scCaption-vert" style={{display: 'block'}}>
          Change the way the file is viewed
        </Text>
      </div>
      <SegmentedControl aria-labelledby="scLabel-vert" aria-describedby="scCaption-vert">
        <SegmentedControl.Button defaultSelected>Preview</SegmentedControl.Button>
        <SegmentedControl.Button>Raw</SegmentedControl.Button>
        <SegmentedControl.Button>Blame</SegmentedControl.Button>
      </SegmentedControl>
    </div>
  ),
  name: '[Example] Associated with a label and caption',
})
