import preview from '../../../.storybook/preview'
import {Component} from '.'

const meta = preview.meta({
  title: 'Experimental/Components/CSSComponent',
})

export const Default = meta.story(() => <Component>Default</Component>)
