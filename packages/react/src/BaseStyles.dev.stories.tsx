import preview from '../.storybook/preview'
import BaseStyles from './BaseStyles'
import type {ComponentProps} from './utils/types'

const meta = preview.type<{args: ComponentProps<typeof BaseStyles>}>().meta({
  title: 'Behaviors/BaseStyles/Dev',
  component: BaseStyles,
})

export const Default = meta.story(() => <>Hello</>)

export const WithStyleProps = meta.story(() => (
  <BaseStyles
    style={{
      color: 'red',
      backgroundColor: 'blue',
      fontFamily: 'Arial',
      lineHeight: '1.5',
    }}
  >
    Hello
  </BaseStyles>
))
