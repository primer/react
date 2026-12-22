import preview from '../../.storybook/preview'
import {MarkGithubIcon} from '@primer/octicons-react'
import Avatar from '../Avatar'
import FormControl from '../FormControl'
import Radio from '.'
import RadioGroup from '../RadioGroup'

const meta = preview.meta({
  title: 'Components/Radio/Features',
  component: Radio,
})

export const WithLeadingVisual = meta.story(() => {
  return (
    <form>
      <RadioGroup name="default-radio-name">
        <RadioGroup.Label>Choices</RadioGroup.Label>
        <FormControl>
          <FormControl.LeadingVisual>
            <MarkGithubIcon />
          </FormControl.LeadingVisual>
          <Radio value="default" />
          <FormControl.Label>Default label</FormControl.Label>
        </FormControl>
        <FormControl>
          <FormControl.LeadingVisual>
            <Avatar src={`https://github.com/lukasoppermann.png`} />
          </FormControl.LeadingVisual>
          <Radio value="avatar" />
          <FormControl.Label>Default label</FormControl.Label>
        </FormControl>
      </RadioGroup>
    </form>
  )
})

export const Disabled = meta.story(() => {
  return (
    <form>
      <FormControl disabled>
        <Radio value="default" name="default-radio-name" />
        <FormControl.Label>Default label</FormControl.Label>
      </FormControl>
    </form>
  )
})

export const WithCaption = meta.story(() => {
  return (
    <form>
      <FormControl>
        <Radio value="default" name="default-radio-name" />
        <FormControl.Label>Default label</FormControl.Label>
        <FormControl.Caption>This is a caption</FormControl.Caption>
      </FormControl>
    </form>
  )
})
