import {setProjectAnnotations} from '@storybook/react-vite'
import type {Preview} from '@storybook/react-vite'
import preview, {decorators, globalTypes} from '../.storybook/preview'

setProjectAnnotations({
  ...preview,
  decorators,
  globalTypes: globalTypes as Preview['globalTypes'],
})
