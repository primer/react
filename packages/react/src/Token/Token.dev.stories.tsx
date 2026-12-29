import preview from '../../.storybook/preview'
import Token from './Token'

const meta = preview.meta({
  title: 'Components/Token/Dev',
  component: Token,
})

export const DevDefault = meta.story(() => <Token text="token" style={{color: 'red', border: '2px solid blue'}} />)
