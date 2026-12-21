import preview from '../../.storybook/preview'
import {useState} from 'react'
import Checkbox from '../Checkbox'
import FormControl from '../FormControl'
import {MarkGithubIcon} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Components/Checkbox/Features',
})

export const WithLeadingVisual = meta.story(() => {
  return (
    <form>
      <FormControl>
        <FormControl.LeadingVisual>
          <MarkGithubIcon />
        </FormControl.LeadingVisual>
        <Checkbox value="default" />
        <FormControl.Label>Default label</FormControl.Label>
      </FormControl>
    </form>
  )
})

export const Disabled = meta.story(() => {
  return (
    <form>
      <FormControl disabled>
        <Checkbox value="default" />
        <FormControl.Label>Default label</FormControl.Label>
      </FormControl>
    </form>
  )
})

export const WithCaption = meta.story(() => {
  return (
    <form>
      <FormControl>
        <Checkbox value="default" />
        <FormControl.Label>Default label</FormControl.Label>
        <FormControl.Caption>This is a caption</FormControl.Caption>
      </FormControl>
    </form>
  )
})

export const Indeterminate = meta.story(() => {
  const [isIndeterminate, setIsIndeterminate] = useState(true)
  return (
    <form>
      <FormControl>
        <Checkbox
          value="default"
          indeterminate={isIndeterminate}
          onChange={() => {
            setIsIndeterminate(!isIndeterminate)
          }}
          checked={false}
        />
        <FormControl.Label>Default label</FormControl.Label>
      </FormControl>
    </form>
  )
})
