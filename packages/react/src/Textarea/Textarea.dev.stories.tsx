import preview from '../../.storybook/preview'
import FormControl from '../FormControl'
import Textarea from '.'
import classes from './Textarea.dev.stories.module.css'

const meta = preview.meta({
  title: 'Components/Textarea/Dev',
  component: Textarea,
})

export const DevDefault = meta.story(() => (
  <form>
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <Textarea className={classes.DevDefaultTextarea} style={{color: 'white'}} value="foo" />
    </FormControl>
  </form>
))
