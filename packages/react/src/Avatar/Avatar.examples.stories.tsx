import {CopilotIcon} from '@primer/octicons-react'
import {renderToStaticMarkup} from 'react-dom/server'
import preview from '../../.storybook/preview'
import {useTheme} from '../next'
import Avatar from './Avatar'

const meta = preview.meta({
  title: 'Components/Avatar/Examples',
  component: Avatar,
})

function copilotSvg(color: string) {
  const svg = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="-6 -6 32 32" color={color}>
      <title>GitHub Copilot</title>
      <CopilotIcon size={20} />
    </svg>,
  )
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// SVG images cannot inherit --fgColor-muted from the page.
const light = copilotSvg('#59636e')
const dark = copilotSvg('#9198a1')

export const TransparentCopilot = meta.story(function TransparentCopilot() {
  const {colorScheme} = useTheme()
  return <Avatar src={colorScheme?.startsWith('dark') ? dark : light} alt="GitHub Copilot" size={32} />
})
