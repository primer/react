import preview from '../../.storybook/preview'
import {KeybindingHint} from './KeybindingHint'

const meta = preview.meta({
  title: 'Experimental/Components/KeybindingHint',
  component: KeybindingHint,
})

export const Default = meta.story({args: {keys: 'Mod+Shift+K'}})
