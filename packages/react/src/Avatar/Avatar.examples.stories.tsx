import {CopilotIcon} from '@primer/octicons-react'
import preview from '../../.storybook/preview'
import Avatar from './Avatar'

const meta = preview.meta({
  title: 'Components/Avatar/Examples',
  component: Avatar,
})

const transparent = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/%3E'

export const TransparentCopilot = meta.story(() => (
  <span style={{display: 'inline-grid', placeItems: 'center', color: 'var(--fgColor-muted)'}}>
    <Avatar src={transparent} alt="GitHub Copilot" size={32} style={{gridArea: '1 / 1'}} />
    <span aria-hidden="true" style={{gridArea: '1 / 1', display: 'flex'}}>
      <CopilotIcon size={20} />
    </span>
  </span>
))
