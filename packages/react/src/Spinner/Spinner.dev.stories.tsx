import preview from '../../.storybook/preview'
import Spinner from './Spinner'
import classes from './Spinner.dev.stories.module.css'

const meta = preview.meta({
  title: 'Components/Spinner/Dev',
  component: Spinner,
})

export const Default = meta.story(() => <Spinner className={classes.SpinnerBorder} size="small" />)
