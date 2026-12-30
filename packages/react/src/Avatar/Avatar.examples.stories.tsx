import {CopilotIcon} from '@primer/octicons-react'
import {renderToStaticMarkup} from 'react-dom/server'
import preview from '../../.storybook/preview'
import {ThemeProvider, useTheme} from '../next'
import Avatar from './Avatar'
import {CSSSizeOverrideRegression} from './Avatar.dev.stories'
import {Size, SizeResponsive, Square} from './Avatar.features.stories'
import {Default} from './Avatar.stories'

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

const examples = [
  {title: 'Default', description: 'The default avatar is round and 20 px wide.', Example: Default.input.render},
  {title: 'Square', description: 'The square prop changes the shape, not the size.', Example: Square.input.render},
  {
    title: 'Transparent Copilot',
    description: 'The transparent avatar shows the background behind the icon.',
    Example: TransparentCopilot.input.render,
  },
  {title: 'Size', description: 'Compare fixed sizes from 4 to 64 px.', Example: Size.input.render},
  {
    title: 'Size Responsive',
    description: 'Resize the window to change the avatar sizes.',
    Example: SizeResponsive.input.render,
  },
  {
    title: 'CSS Size Override Regression',
    description: 'The inline width and height keep the avatar at 16 px.',
    Example: CSSSizeOverrideRegression,
  },
]

export const Gallery = meta.story(() => (
  <div id="avatar-gallery" style={{maxWidth: 920, padding: 24, background: 'var(--bgColor-default)'}}>
    {examples.map(({title, description, Example}) => (
      <section key={title}>
        <h2 style={{margin: 0, fontSize: 18}}>{title}</h2>
        <p style={{margin: '4px 0 12px'}}>{description}</p>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 20}}>
          {(['legacy', 'modern'] as const).map(appearance => (
            <div
              key={appearance}
              style={{
                flex: '1 1 360px',
                minWidth: 0,
                padding: 12,
                border: '1px solid var(--borderColor-default)',
                borderRadius: 8,
              }}
            >
              <strong>{`appearance="${appearance}"`}</strong>
              <ThemeProvider appearance={appearance}>
                <div style={{marginTop: 12}}>
                  <Example />
                </div>
              </ThemeProvider>
            </div>
          ))}
        </div>
      </section>
    ))}
  </div>
))
